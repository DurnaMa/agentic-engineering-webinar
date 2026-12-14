import { createServer, type IncomingMessage, type Server } from 'node:http'
import type { Duplex } from 'node:stream'
import { WebSocketServer, type WebSocket } from 'ws'
import {
  parseClientMessage,
  type ClientMessage,
  type ServerMessage,
} from '../../src/multiplayer/protocol'
import { Lobby } from './lobby'
import { RateLimiter } from './rateLimiter'
import type { TableUser } from './table'

export const WS_PATH = '/ws'
const MAX_MESSAGE_BYTES = 4 * 1024
const AUTH_TIMEOUT_MS = 10_000
const HEARTBEAT_MS = 30_000
const MAX_CONNECTIONS = 500
/** Burst of 20 messages, then 5 per second; repeated abuse closes the connection. */
const RATE_CAPACITY = 20
const RATE_PER_SECOND = 5
const MAX_RATE_VIOLATIONS = 20

export interface GameServerOptions {
  port: number
  /** Exact origins allowed to open a WebSocket, e.g. https://tres.example.org. */
  allowedOrigins: readonly string[]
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
  user: TableUser | null
  limiter: RateLimiter
  violations: number
  alive: boolean
}

/** HTTP health endpoint plus the WebSocket game endpoint. See ADR 0005. */
export async function startGameServer(options: GameServerOptions): Promise<RunningGameServer> {
  const log = options.log ?? ((message: string) => console.log(message))
  const connections = new Map<string, Set<Connection>>()
  const allConnections = new Set<Connection>()

  const send = (socket: WebSocket, message: ServerMessage) => {
    if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(message))
  }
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
    if (
      path !== WS_PATH ||
      !options.allowedOrigins.includes(origin) ||
      wss.clients.size >= MAX_CONNECTIONS
    ) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n')
      socket.destroy()
      return
    }
    wss.handleUpgrade(request, socket, head, (ws) => wss.emit('connection', ws, request))
  })

  const register = (connection: Connection, user: TableUser) => {
    connection.user = user
    const set = connections.get(user.userId) ?? new Set<Connection>()
    set.add(connection)
    connections.set(user.userId, set)
    send(connection.socket, { type: 'welcome', displayName: user.displayName })
    lobby.connected(user)
  }

  const unregister = (connection: Connection) => {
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
    if (!user) {
      send(connection.socket, { type: 'error', code: 'unauthorized' })
      connection.socket.close(4001, 'unauthorized')
      return
    }
    if (connection.socket.readyState === connection.socket.OPEN) register(connection, user)
  }

  const handleMessage = (connection: Connection, message: ClientMessage) => {
    if (message.type === 'auth') {
      if (!connection.user) void handleAuth(connection, message.token)
      return
    }
    if (!connection.user) return send(connection.socket, { type: 'error', code: 'unauthorized' })
    lobby.handle(connection.user, message)
  }

  wss.on('connection', (socket: WebSocket) => {
    const connection: Connection = {
      socket,
      user: null,
      limiter: new RateLimiter(RATE_CAPACITY, RATE_PER_SECOND),
      violations: 0,
      alive: true,
    }
    allConnections.add(connection)
    const authTimer = setTimeout(() => {
      if (!connection.user) socket.close(4001, 'unauthorized')
    }, AUTH_TIMEOUT_MS)

    socket.on('pong', () => (connection.alive = true))
    socket.on('message', (data, isBinary) => {
      if (!connection.limiter.tryTake()) {
        connection.violations++
        if (connection.violations > MAX_RATE_VIOLATIONS) socket.close(4008, 'rate limited')
        else send(socket, { type: 'error', code: 'rate-limited' })
        return
      }
      const message = isBinary ? null : parseClientMessage(data.toString())
      if (!message) return send(socket, { type: 'error', code: 'invalid-message' })
      handleMessage(connection, message)
    })
    socket.on('close', () => {
      clearTimeout(authTimer)
      allConnections.delete(connection)
      unregister(connection)
    })
    socket.on('error', () => socket.terminate())
  })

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
