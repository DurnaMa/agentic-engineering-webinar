import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from '../App'
import { MemoryAccountService } from '../account/memoryAccountService'
import { redactForViewer } from '../game/redact'
import { createRoundForSeats } from '../game/setup'
import { card, filler, makeState } from '../game/testUtils'
import type { GameState } from '../game/types'
import type { SocketLike } from './client'
import type { ServerMessage, TableSnapshot } from './protocol'

const SERVER = 'ws://game.test/ws'
const KIM = { email: 'kim@example.org', password: 'geheim123', displayName: 'Kim' }

class FakeSocket implements SocketLike {
  readyState = 0
  sent: unknown[] = []
  onopen: (() => void) | null = null
  onmessage: ((event: { data: unknown }) => void) | null = null
  onclose: (() => void) | null = null
  send(data: string) {
    this.sent.push(JSON.parse(data))
  }
  close() {
    this.readyState = 3
  }
  open() {
    this.readyState = 1
    this.onopen?.()
  }
  receive(message: ServerMessage) {
    this.onmessage?.({ data: JSON.stringify(message) })
  }
}

let sockets: FakeSocket[] = []
const createSocket = () => {
  const socket = new FakeSocket()
  sockets.push(socket)
  return socket
}

beforeEach(() => {
  sockets = []
  sessionStorage.clear()
})

const signedInService = async () => {
  const service = new MemoryAccountService()
  await service.signUp(KIM)
  return service
}

const lobbySnapshot = (overrides: Partial<TableSnapshot> = {}): TableSnapshot => ({
  code: 'K7M2QX',
  phase: 'lobby',
  difficulty: 'medium',
  seats: [{ name: 'Kim', isBot: false, isHost: true, connected: true, replacedByBot: false }],
  mySeat: 0,
  isHost: true,
  gameVersion: 0,
  game: null,
  turnDeadline: null,
  serverTime: Date.now(),
  ...overrides,
})

/** Opens the socket, answers the login and returns the connection. */
async function connectAndWelcome() {
  await waitFor(() => expect(sockets).toHaveLength(1))
  const socket = sockets[0]
  act(() => socket.open())
  await waitFor(() => expect(socket.sent[0]).toEqual({ type: 'auth', token: 'token-user-1' }))
  act(() => socket.receive({ type: 'welcome', displayName: 'Kim' }))
  return socket
}

describe('multiplayer entry', () => {
  it('is only offered to signed-in players when a game server is configured', async () => {
    const { unmount } = render(
      <App accountService={new MemoryAccountService()} serverUrl={SERVER} inviteCode={null} />,
    )
    expect(screen.queryByRole('button', { name: 'Mit Freunden spielen' })).not.toBeInTheDocument()
    unmount()
    render(<App accountService={await signedInService()} serverUrl={null} inviteCode={null} />)
    await screen.findByRole('button', { name: 'Mein Konto: Kim' })
    expect(screen.queryByRole('button', { name: 'Mit Freunden spielen' })).not.toBeInTheDocument()
  })

  it('opens a table and shows the waiting room with host controls', async () => {
    const user = userEvent.setup()
    render(
      <App
        accountService={await signedInService()}
        serverUrl={SERVER}
        inviteCode={null}
        createSocket={createSocket}
      />,
    )
    await user.click(await screen.findByRole('button', { name: 'Mit Freunden spielen' }))
    await user.click(screen.getByRole('button', { name: 'Tisch eröffnen' }))
    const socket = await connectAndWelcome()
    expect(socket.sent[1]).toEqual({ type: 'create-table', difficulty: 'medium' })

    act(() => socket.receive({ type: 'table', table: lobbySnapshot() }))
    expect(screen.getByText('K7M2QX')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Einladungslink' })).toHaveValue(
      'http://localhost:3000/?tisch=K7M2QX',
    )
    expect(screen.getByRole('button', { name: 'Runde starten' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Bot hinzufügen' }))
    expect(socket.sent.at(-1)).toEqual({ type: 'add-bot' })
  })

  it('joins via invite link after signing in', async () => {
    const service = new MemoryAccountService()
    render(
      <App
        accountService={service}
        serverUrl={SERVER}
        inviteCode="k7m2qx"
        createSocket={createSocket}
      />,
    )
    expect(await screen.findByText(/Melde dich an, um dem Tisch/)).toBeInTheDocument()
    await act(() => service.signUp(KIM))
    const socket = await connectAndWelcome()
    expect(socket.sent[1]).toEqual({ type: 'join-table', code: 'K7M2QX' })
  })

  it('returns to the start screen with a message when the code is unknown', async () => {
    render(
      <App
        accountService={await signedInService()}
        serverUrl={SERVER}
        inviteCode="K7M2QX"
        createSocket={createSocket}
      />,
    )
    const socket = await connectAndWelcome()
    act(() => socket.receive({ type: 'error', code: 'table-not-found' }))
    expect(
      await screen.findByText('Diesen Tisch gibt es nicht (mehr). Prüfe den Code.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Spiel starten' })).toBeInTheDocument()
  })
})

describe('playing online', () => {
  const seats = [
    { name: 'Alex', isBot: false },
    { name: 'Kim', isBot: false },
  ]

  async function startedGame(preset?: GameState) {
    render(
      <App
        accountService={await signedInService()}
        serverUrl={SERVER}
        inviteCode="K7M2QX"
        createSocket={createSocket}
      />,
    )
    const socket = await connectAndWelcome()
    const game = preset ?? { ...createRoundForSeats(seats, 7), currentPlayerIndex: 1 }
    const table = lobbySnapshot({
      phase: 'playing',
      mySeat: 1,
      isHost: false,
      seats: [
        { name: 'Alex', isBot: false, isHost: true, connected: true, replacedByBot: false },
        { name: 'Kim', isBot: false, isHost: false, connected: true, replacedByBot: false },
      ],
      gameVersion: 1,
      game: redactForViewer(game, 1),
      turnDeadline: Date.now() + 60_000,
    })
    act(() => socket.receive({ type: 'table', table }))
    return { socket, game }
  }

  it('shows the own hand, the opponent by name and the turn timer', async () => {
    const { game } = await startedGame()
    expect(screen.getByRole('list', { name: 'Deine Hand: 7 Karten' })).toBeInTheDocument()
    expect(
      within(screen.getByRole('list', { name: 'Gegner' })).getByText('Alex'),
    ).toBeInTheDocument()
    expect(screen.getByText(/Deine Zugzeit: (60|59) s/)).toBeInTheDocument()
    expect(game.players[1].hand).toHaveLength(7)
  })

  it('sends moves without a seat number', async () => {
    const user = userEvent.setup()
    const red7 = card('red', 'number', 7)
    const fixed = makeState([filler(3), [red7, card('blue', 'number', 2)]], {
      currentPlayerIndex: 1,
    })
    const { socket } = await startedGame(fixed)
    await user.click(screen.getByRole('button', { name: 'Koralle 7' }))
    expect(socket.sent.at(-1)).toEqual({
      type: 'action',
      action: { type: 'PLAY_CARD', cardId: red7.id },
    })
  })

  it('asks before leaving a running round', async () => {
    const user = userEvent.setup()
    const { socket } = await startedGame()
    await user.click(screen.getByRole('button', { name: 'Tisch verlassen' }))
    expect(screen.getByText(/zählt dann als Niederlage/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Verlassen' }))
    expect(socket.sent.at(-1)).toEqual({ type: 'leave-table' })
    act(() => socket.receive({ type: 'left-table', reason: 'left' }))
    expect(await screen.findByRole('button', { name: 'Spiel starten' })).toBeInTheDocument()
  })

  it('explains when a bot took over the seat', async () => {
    const { socket } = await startedGame()
    act(() => socket.receive({ type: 'left-table', reason: 'replaced' }))
    expect(await screen.findByText(/ein Bot hat deinen Platz übernommen/)).toBeInTheDocument()
  })
})

describe('card flights online', () => {
  const seats = [
    { name: 'Alex', isBot: false },
    { name: 'Kim', isBot: false },
  ]
  const playingSnapshot = (game: GameState, gameVersion: number) =>
    lobbySnapshot({
      phase: 'playing',
      gameVersion,
      game: redactForViewer(game, 0),
      turnDeadline: Date.now() + 60_000,
    })

  async function openTable() {
    render(
      <App
        accountService={await signedInService()}
        serverUrl={SERVER}
        inviteCode="K7M2QX"
        createSocket={createSocket}
      />,
    )
    return connectAndWelcome()
  }

  const isLocked = () => document.querySelector('fieldset.game__controls')?.hasAttribute('disabled')

  it('deals with flights when the round starts at the table', async () => {
    const socket = await openTable()
    act(() => socket.receive({ type: 'table', table: lobbySnapshot() }))
    act(() =>
      socket.receive({ type: 'table', table: playingSnapshot(createRoundForSeats(seats, 3), 1) }),
    )
    expect(document.querySelectorAll('.flying-card').length).toBeGreaterThan(0)
    expect(isLocked()).toBe(true)
  })

  it('shows the current state right away after a reload in the middle of a round', async () => {
    const socket = await openTable()
    act(() =>
      socket.receive({ type: 'table', table: playingSnapshot(createRoundForSeats(seats, 3), 4) }),
    )
    expect(document.querySelector('.flying-card')).toBeNull()
    expect(isLocked()).toBe(false)
  })
})
