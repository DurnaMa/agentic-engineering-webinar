import type { IncomingMessage } from 'node:http'

export const MAX_CONNECTIONS = 500
export const MAX_CONNECTIONS_PER_IP = 10
/** Connections that have not logged in yet; keeps cheap socket floods from blocking real players. */
export const MAX_UNAUTHENTICATED = 100

/**
 * Client address for per-IP limits. Behind our own reverse proxy (Caddy, Epic 3c-2) every
 * request comes from the proxy, so the proxy's X-Forwarded-For is used; never trust it otherwise.
 */
export function clientIp(request: IncomingMessage, trustProxy: boolean): string {
  if (trustProxy) {
    const forwarded = request.headers['x-forwarded-for']
    const chain = (Array.isArray(forwarded) ? forwarded.join(',') : (forwarded ?? '')).split(',')
    const last = chain
      .map((entry) => entry.trim())
      .filter(Boolean)
      .at(-1)
    if (last) return last
  }
  return request.socket.remoteAddress ?? 'unknown'
}

/** Counts open connections per IP and those still waiting for login. */
export class Admission {
  private total = 0
  private unauthenticated = 0
  private readonly perIp = new Map<string, number>()

  /** Reserves a slot for a new connection; false means refuse it. */
  admit(ip: string): boolean {
    const fromIp = this.perIp.get(ip) ?? 0
    if (this.total >= MAX_CONNECTIONS) return false
    if (this.unauthenticated >= MAX_UNAUTHENTICATED) return false
    if (fromIp >= MAX_CONNECTIONS_PER_IP) return false
    this.total++
    this.unauthenticated++
    this.perIp.set(ip, fromIp + 1)
    return true
  }

  authenticated(): void {
    this.unauthenticated = Math.max(0, this.unauthenticated - 1)
  }

  release(ip: string, wasAuthenticated: boolean): void {
    this.total = Math.max(0, this.total - 1)
    if (!wasAuthenticated) this.unauthenticated = Math.max(0, this.unauthenticated - 1)
    const fromIp = (this.perIp.get(ip) ?? 1) - 1
    if (fromIp <= 0) this.perIp.delete(ip)
    else this.perIp.set(ip, fromIp)
  }
}

/** Expiry (ms since epoch) of an already verified JWT, to end the session with the token. */
export function tokenExpiry(token: string): number | null {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString())
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null
  } catch {
    return null
  }
}
