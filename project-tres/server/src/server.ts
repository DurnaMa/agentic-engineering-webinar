import { createServer, type IncomingMessage, type Server } from 'node:http'
import type { Duplex } from 'node:stream'
import { WebSocketServer, type WebSocket } from 'ws'
import {
  parseClientMessage,
  type ClientMessage,
  type ServerMessage,
} from '../../src/multiplayer/protocol'
import { Admission, clientIp, tokenExpiry } from './admission'
import { Lobby } from './lobby'
import { RateLimiter } from './rateLimiter'
import type { TableUser } from './table'

export const WS_PATH = '/ws'
const MAX_MESSAGE_BYTES = 4 * 1024
const AUTH_TIMEOUT_MS = 5_000
const HEARTBEAT_MS = 30_000
/** Burst of 20 messages, then 5 per second; sustained abuse closes the connection. */
const RATE_CAPACITY = 20
const RATE_PER_SECOND = 5
const MAX_RATE_VIOLATIONS = 20
/** Close code that tells the browser to reconnect with a fresh token. */
export const CLOSE_TOKEN_EXPIRED = 4002
const CLOSE_UNAUTHORIZED = 4001

export interface GameServerOptions {
  port: number
  /** Exact origins allowed to open a WebSocket, e.g. https://tres.example.org. */
  allowedOrigins: readonly string[]
  /** Only behind our own reverse proxy: take the client IP from X-Forwarded-For. */
  trustProxy?: boolean
  verifyToken(token: string): Promise<TableUser | null>
  recordResult(userId: string, won: boolean): Promise<void>
  log?: (message: string) => void
}

export interface RunningGameServer {
  port: number
  close(): Promise<void>
}

interface Connection {
  socket: WebSocket
  ip: string
  user: TableUser | null
  authPending: boolean
  limiter: RateLimiter
  violations: number
  alive: boolean
  timers: ReturnType<typeof setTimeout>[]
}

const send = (socket: WebSocket, message: ServerMessage) => {
  if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(message))
}

function refuse(socket: Duplex) {
  socket.write('HTTP/1.1 403 Forbidden\r\n\r\n')
  socket.destroy()
}

/** HTTP health endpoint plus the WebSocket game endpoint. See ADR 0005. */
export async function startGameServer(options: GameServerOptions): Promise<RunningGameServer> {
  const log = options.log ?? ((message: string) => console.log(message))
  const connections = new Map<string, Set<Connection>>()
  const allConnections = new Set<Connection>()
  const admission = new Admission()

  const lobby = new Lobby({
    scheduler: {
      now: () => Date.now(),
      setTimeout: (callback, ms) => setTimeout(callback, ms),
      clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
    },
    random: Math.random,
    send: (userId, message) =>
      connections.get(userId)?.forEach((connection) => send(connection.socket, message)),
    recordResult: (userId, won) => {
      options.recordResult(userId, won).catch((error: unknown) => log(`stats: ${String(error)}`))
    },
  })

  const httpServer = createServer((request, response) => {
    if (request.method === 'GET' && request.url === '/health') {
      response.writeHead(200, { 'content-type': 'text/plain' }).end('ok')
      return
    }
    response.writeHead(404).end()
  })
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE_BYTES })

  httpServer.on('upgrade', (request: IncomingMessage, socket: Duplex, head: Buffer) => {
    const origin = request.headers.origin ?? ''
    const path = new URL(request.url ?? '/', 'http://localhost').pathname
    if (path !== WS_PATH || !options.allowedOrigins.includes(origin)) return refuse(socket)
    const ip = clientIp(request, options.trustProxy ?? false)
    if (!admission.admit(ip)) return refuse(socket)
    wss.handleUpgrade(request, socket, head, (ws) => accept(ws, ip))
  })

  const register = (connection: Connection, user: TableUser, token: string) => {
    connection.user = user
    admission.authenticated()
    const set = connections.get(user.userId) ?? new Set<Connection>()
    set.add(connection)
    connections.set(user.userId, set)
    // The session ends with the token; the browser reconnects with a refreshed one.
    const expiry = tokenExpiry(token)
    if (expiry !== null) {
      const timer = setTimeout(
        () => connection.socket.close(CLOSE_TOKEN_EXPIRED, 'token expired'),
        Math.max(0, expiry - Date.now()),
      )
      connection.timers.push(timer)
    }
    send(connection.socket, { type: 'welcome', displayName: user.displayName })
    lobby.connected(user)
  }

  const unregister = (connection: Connection) => {
    connection.timers.forEach(clearTimeout)
    allConnections.delete(connection)
    admission.release(connection.ip, connection.user !== null)
    const user = connection.user
    if (!user) return
    const set = connections.get(user.userId)
    set?.delete(connection)
    if (set && set.size === 0) {
      connections.delete(user.userId)
      lobby.disconnected(user.userId)
    }
  }

  const handleAuth = async (connection: Connection, token: string) => {
    const user = await options.verifyToken(token).catch(() => null)
    connection.authPending = false
    if (connection.socket.readyState !== connection.socket.OPEN) return
    if (!user) {
      send(connection.socket, { type: 'error', code: 'unauthorized' })
      connection.socket.close(CLOSE_UNAUTHORIZED, 'unauthorized')
      return
    }
    register(connection, user, token)
  }

  const handleMessage = (connection: Connection, message: ClientMessage) => {
    if (message.type === 'auth') {
      // One login per connection; parallel attempts would multiply calls to Supabase.
      if (connection.user || connection.authPending) return
      connection.authPending = true
      void handleAuth(connection, message.token)
      return
    }
    if (!connection.user) return send(connection.socket, { type: 'error', code: 'unauthorized' })
    lobby.handle(connection.user, message)
  }

  const onRawMessage = (connection: Connection, data: string | null) => {
    if (!connection.limiter.tryTake()) {
      connection.violations++
      if (connection.violations > MAX_RATE_VIOLATIONS) connection.socket.close(4008, 'rate limited')
      else send(connection.socket, { type: 'error', code: 'rate-limited' })
      return
    }
    connection.violations = Math.max(0, connection.violations - 1)
    const message = data === null ? null : parseClientMessage(data)
    if (!message) return send(connection.socket, { type: 'error', code: 'invalid-message' })
    handleMessage(connection, message)
  }

  const accept = (socket: WebSocket, ip: string) => {
    const connection: Connection = {
      socket,
      ip,
      user: null,
      authPending: false,
      limiter: new RateLimiter(RATE_CAPACITY, RATE_PER_SECOND),
      violations: 0,
      alive: true,
      timers: [],
    }
    allConnections.add(connection)
    connection.timers.push(
      setTimeout(() => {
        if (!connection.user) socket.close(CLOSE_UNAUTHORIZED, 'unauthorized')
      }, AUTH_TIMEOUT_MS),
    )
    socket.on('pong', () => (connection.alive = true))
    socket.on('message', (data, isBinary) =>
      onRawMessage(connection, isBinary ? null : data.toString()),
    )
    socket.on('close', () => unregister(connection))
    socket.on('error', () => socket.terminate())
  }

  // Drop connections that stopped answering (e.g. laptop lid closed) so the grace timer starts.
  const heartbeat = setInterval(() => {
    for (const connection of allConnections) {
      if (!connection.alive) {
        connection.socket.terminate()
        continue
      }
      connection.alive = false
      connection.socket.ping()
    }
  }, HEARTBEAT_MS)

  await new Promise<void>((resolve) => httpServer.listen(options.port, resolve))
  const address = httpServer.address()
  const port = typeof address === 'object' && address ? address.port : options.port

  return {
    port,
    close: () => closeServer(httpServer, wss, lobby, heartbeat),
  }
}

function closeServer(
  httpServer: Server,
  wss: WebSocketServer,
  lobby: Lobby,
  heartbeat: ReturnType<typeof setInterval>,
): Promise<void> {
  clearInterval(heartbeat)
  lobby.closeAll()
  for (const socket of wss.clients) socket.close(1001, 'server shutdown')
  wss.close()
  return new Promise((resolve) => httpServer.close(() => resolve()))
}
