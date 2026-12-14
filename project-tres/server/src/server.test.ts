// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest'
import type { ServerMessage } from '../../src/multiplayer/protocol'
import { startGameServer, type RunningGameServer } from './server'

const ORIGIN = 'http://localhost:5173'
const USERS: Record<string, { userId: string; displayName: string }> = {
  'token-kim': { userId: 'u-kim', displayName: 'Kim' },
  'token-alex': { userId: 'u-alex', displayName: 'Alex' },
}

let server: RunningGameServer | null = null
afterEach(async () => {
  await server?.close()
  server = null
})

async function start() {
  server = await startGameServer({
    port: 0,
    allowedOrigins: [ORIGIN],
    verifyToken: async (token) => USERS[token] ?? null,
    recordResult: async () => {},
    log: () => {},
  })
  return server.port
}

/** Minimal test client: collects messages and waits for the next matching one. */
function connect(port: number, origin = ORIGIN) {
  const socket = new WebSocket(`ws://localhost:${port}/ws`, { headers: { origin } } as never)
  const received: ServerMessage[] = []
  const waiters: { match: (m: ServerMessage) => boolean; resolve: (m: ServerMessage) => void }[] =
    []
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data)) as ServerMessage
    received.push(message)
    const index = waiters.findIndex((waiter) => waiter.match(message))
    if (index !== -1) waiters.splice(index, 1)[0].resolve(message)
  })
  const opened = new Promise<void>((resolve, reject) => {
    socket.addEventListener('open', () => resolve())
    socket.addEventListener('error', () => reject(new Error('connection failed')))
  })
  return {
    socket,
    received,
    opened,
    send: (message: unknown) => socket.send(JSON.stringify(message)),
    next: (match: (m: ServerMessage) => boolean) =>
      new Promise<ServerMessage>((resolve) => {
        const found = received.find(match)
        if (found) {
          received.splice(received.indexOf(found), 1)
          return resolve(found)
        }
        waiters.push({ match, resolve })
      }),
  }
}

describe('game server', () => {
  it('answers the health check', async () => {
    const port = await start()
    const response = await fetch(`http://localhost:${port}/health`)
    expect(await response.text()).toBe('ok')
  })

  it('rejects WebSockets from foreign origins', async () => {
    const port = await start()
    const client = connect(port, 'https://evil.example')
    await expect(client.opened).rejects.toThrow('connection failed')
  })

  it('rejects invalid tokens', async () => {
    const port = await start()
    const client = connect(port)
    await client.opened
    client.send({ type: 'auth', token: 'forged' })
    expect(await client.next((m) => m.type === 'error')).toEqual({
      type: 'error',
      code: 'unauthorized',
    })
  })

  it('accepts only one login per connection', async () => {
    let calls = 0
    server = await startGameServer({
      port: 0,
      allowedOrigins: [ORIGIN],
      verifyToken: async (token) => {
        calls++
        await new Promise((resolve) => setTimeout(resolve, 20))
        return USERS[token] ?? null
      },
      recordResult: async () => {},
      log: () => {},
    })
    const client = connect(server.port)
    await client.opened
    for (let i = 0; i < 5; i++) client.send({ type: 'auth', token: 'token-kim' })
    await client.next((m) => m.type === 'welcome')
    client.send({ type: 'auth', token: 'token-alex' })
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(calls).toBe(1)
    client.socket.close()
  })

  it('lets two players meet at a table without leaking hidden cards', async () => {
    const port = await start()
    const kim = connect(port)
    const alex = connect(port)
    await Promise.all([kim.opened, alex.opened])
    kim.send({ type: 'auth', token: 'token-kim' })
    alex.send({ type: 'auth', token: 'token-alex' })
    await kim.next((m) => m.type === 'welcome')
    await alex.next((m) => m.type === 'welcome')

    kim.send({ type: 'create-table', difficulty: 'medium' })
    const created = await kim.next((m) => m.type === 'table')
    const code = created.type === 'table' ? created.table.code : ''
    alex.send({ type: 'join-table', code: code.toLowerCase() })
    await alex.next((m) => m.type === 'table')

    kim.send({ type: 'start-round' })
    const started = await alex.next((m) => m.type === 'table' && m.table.phase === 'playing')
    if (started.type !== 'table' || !started.table.game) throw new Error('no game')
    const kimHand = started.table.game.players[0].hand
    expect(kimHand).toHaveLength(7)
    expect(kimHand.every((card) => card.id.startsWith('hidden'))).toBe(true)
    expect(started.table.game.players[1].hand.some((card) => card.id.startsWith('hidden'))).toBe(
      false,
    )
    kim.socket.close()
    alex.socket.close()
  })
})
