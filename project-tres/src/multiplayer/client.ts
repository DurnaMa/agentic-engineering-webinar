import type { ClientMessage, ServerMessage } from './protocol'

export type ConnectionStatus = 'connecting' | 'online' | 'reconnecting' | 'closed'

/** The parts of a WebSocket the client uses; a fake can stand in for tests. */
export interface SocketLike {
  readyState: number
  send(data: string): void
  close(code?: number): void
  onopen: (() => void) | null
  onmessage: ((event: { data: unknown }) => void) | null
  onclose: (() => void) | null
}

export type SocketFactory = (url: string) => SocketLike

const OPEN = 1
const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000]

export interface MultiplayerClientOptions {
  url: string
  getToken: () => Promise<string | null>
  onMessage: (message: ServerMessage) => void
  onStatus: (status: ConnectionStatus) => void
  /** Sent after every successful (re)login, e.g. to rejoin the table. */
  onReady: () => void
  createSocket?: SocketFactory
}

/**
 * WebSocket connection to the game server: logs in with the Supabase token and reconnects
 * with backoff after a drop, so a short network hiccup keeps the seat (60 s grace on the server).
 */
export class MultiplayerClient {
  private socket: SocketLike | null = null
  private attempt = 0
  private retryTimer: ReturnType<typeof setTimeout> | null = null
  private stopped = false
  private readonly options: MultiplayerClientOptions

  constructor(options: MultiplayerClientOptions) {
    this.options = options
  }

  start(): void {
    this.stopped = false
    this.open()
  }

  send(message: ClientMessage): void {
    if (this.socket?.readyState === OPEN) this.socket.send(JSON.stringify(message))
  }

  stop(): void {
    this.stopped = true
    if (this.retryTimer) clearTimeout(this.retryTimer)
    this.socket?.close(1000)
    this.socket = null
    this.options.onStatus('closed')
  }

  private open(): void {
    const create = this.options.createSocket ?? ((url) => new WebSocket(url) as SocketLike)
    const socket = create(this.options.url)
    this.socket = socket
    socket.onopen = () => void this.login(socket)
    socket.onmessage = (event) => this.receive(event.data)
    socket.onclose = () => this.dropped(socket)
  }

  private async login(socket: SocketLike): Promise<void> {
    const token = await this.options.getToken()
    if (!token || socket !== this.socket) return socket.close(1000)
    socket.send(JSON.stringify({ type: 'auth', token } satisfies ClientMessage))
  }

  private receive(data: unknown): void {
    let message: ServerMessage
    try {
      message = JSON.parse(String(data)) as ServerMessage
    } catch {
      return
    }
    if (message.type === 'welcome') {
      this.attempt = 0
      this.options.onStatus('online')
      this.options.onReady()
    }
    this.options.onMessage(message)
  }

  private dropped(socket: SocketLike): void {
    if (socket !== this.socket || this.stopped) return
    this.socket = null
    const delay = RETRY_DELAYS_MS[Math.min(this.attempt, RETRY_DELAYS_MS.length - 1)]
    this.attempt++
    this.options.onStatus('reconnecting')
    this.retryTimer = setTimeout(() => this.open(), delay)
  }
}
