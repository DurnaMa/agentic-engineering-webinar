// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  RECONNECT_GRACE_MS,
  TURN_TIME_MS,
  type ServerMessage,
} from '../../src/multiplayer/protocol'
import { Lobby } from './lobby'
import { calculateTransitionDurationMs } from '../../src/pacing/flights'
import { CHOICE_THINK_MS, FORCED_THINK_MS } from '../../src/pacing/botThinkTime'
import { TABLE_IDLE_TIMEOUT_MS } from './table'

const KIM = { userId: 'u-kim', displayName: 'Kim' }
const ALEX = { userId: 'u-alex', displayName: 'Alex' }
const SAM = { userId: 'u-sam', displayName: 'Sam' }

function setup(codes: string[] = []) {
  const messages: { userId: string; message: ServerMessage }[] = []
  const results: { userId: string; won: boolean }[] = []
  const lobby = new Lobby({
    scheduler: {
      now: () => Date.now(),
      setTimeout: (callback, ms) => setTimeout(callback, ms),
      clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
    },
    random: () => 0.25,
    send: (userId, message) => messages.push({ userId, message }),
    recordResult: (userId, won) => results.push({ userId, won }),
    createCode: () => codes.shift() ?? 'ABC234',
  })
  const lastTable = (userId: string) => {
    const found = messages.filter((m) => m.userId === userId && m.message.type === 'table').at(-1)
    return found?.message.type === 'table' ? found.message.table : undefined
  }
  const lastMessage = (userId: string) =>
    messages.filter((m) => m.userId === userId).at(-1)?.message
  return { lobby, messages, results, lastTable, lastMessage }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('lobby', () => {
  it('creates a private table that others join by code', () => {
    const { lobby, lastTable } = setup()
    lobby.handle(KIM, { type: 'create-table', difficulty: 'hard' })
    lobby.handle(ALEX, { type: 'join-table', code: 'ABC234' })
    const view = lastTable(ALEX.userId)!
    expect(view.code).toBe('ABC234')
    expect(view.seats.map((seat) => seat.name)).toEqual(['Kim', 'Alex'])
    expect(view.mySeat).toBe(1)
    expect(view.isHost).toBe(false)
    expect(lastTable(KIM.userId)!.isHost).toBe(true)
  })

  it('reports unknown codes and full tables', () => {
    const { lobby, lastMessage } = setup()
    lobby.handle(SAM, { type: 'join-table', code: 'ZZZ999' })
    expect(lastMessage(SAM.userId)).toEqual({ type: 'error', code: 'table-not-found' })
    lobby.handle(KIM, { type: 'create-table', difficulty: 'medium' })
    lobby.handle(KIM, { type: 'add-bot' })
    lobby.handle(KIM, { type: 'add-bot' })
    lobby.handle(KIM, { type: 'add-bot' })
    lobby.handle(SAM, { type: 'join-table', code: 'ABC234' })
    expect(lastMessage(SAM.userId)).toEqual({ type: 'error', code: 'table-full' })
  })

  it('keeps the current seat when joining another table fails', () => {
    const { lobby, lastTable, lastMessage } = setup(['AAAAAA', 'BBBBBB'])
    lobby.handle(KIM, { type: 'create-table', difficulty: 'medium' })
    lobby.handle(ALEX, { type: 'create-table', difficulty: 'medium' })
    lobby.handle(ALEX, { type: 'add-bot' })
    lobby.handle(ALEX, { type: 'start-round' })
    lobby.handle(KIM, { type: 'join-table', code: 'BBBBBB' })
    expect(lastMessage(KIM.userId)).toEqual({ type: 'error', code: 'table-started' })
    lobby.handle(KIM, { type: 'add-bot' })
    expect(lastTable(KIM.userId)!.code).toBe('AAAAAA')
    expect(lastTable(KIM.userId)!.seats).toHaveLength(2)
  })

  it('lets only the host add bots and start, and needs two seats', () => {
    const { lobby, lastMessage, lastTable } = setup()
    lobby.handle(KIM, { type: 'create-table', difficulty: 'medium' })
    lobby.handle(KIM, { type: 'start-round' })
    expect(lastMessage(KIM.userId)).toEqual({ type: 'error', code: 'not-enough-players' })
    lobby.handle(ALEX, { type: 'join-table', code: 'ABC234' })
    lobby.handle(ALEX, { type: 'add-bot' })
    expect(lastMessage(ALEX.userId)).toEqual({ type: 'error', code: 'not-host' })
    lobby.handle(KIM, { type: 'start-round' })
    expect(lastTable(ALEX.userId)!.phase).toBe('playing')
  })

  it('passes the host role on and closes the table when the last human leaves', () => {
    const { lobby, lastTable, lastMessage } = setup()
    lobby.handle(KIM, { type: 'create-table', difficulty: 'medium' })
    lobby.handle(ALEX, { type: 'join-table', code: 'ABC234' })
    lobby.handle(KIM, { type: 'leave-table' })
    expect(lastTable(ALEX.userId)!.isHost).toBe(true)
    lobby.handle(ALEX, { type: 'leave-table' })
    expect(lastMessage(ALEX.userId)).toEqual({ type: 'left-table', reason: 'left' })
    expect(lobby.tableCount).toBe(0)
  })

  it('closes an idle table after 30 minutes', () => {
    const { lobby, lastMessage } = setup()
    lobby.handle(KIM, { type: 'create-table', difficulty: 'medium' })
    vi.advanceTimersByTime(TABLE_IDLE_TIMEOUT_MS)
    expect(lastMessage(KIM.userId)).toEqual({ type: 'left-table', reason: 'closed' })
    expect(lobby.tableCount).toBe(0)
  })
})

describe('playing at a table', () => {
  function startedTable() {
    const ctx = setup()
    ctx.lobby.handle(KIM, { type: 'create-table', difficulty: 'medium' })
    ctx.lobby.handle(ALEX, { type: 'join-table', code: 'ABC234' })
    ctx.lobby.handle(KIM, { type: 'start-round' })
    return ctx
  }

  it('shows each player only their own cards', () => {
    const { lastTable } = startedTable()
    const kimView = lastTable(KIM.userId)!.game!
    const alexView = lastTable(ALEX.userId)!.game!
    expect(kimView.players[0].hand.some((card) => card.id.startsWith('hidden'))).toBe(false)
    expect(kimView.players[1].hand.every((card) => card.id.startsWith('hidden'))).toBe(true)
    expect(alexView.players[0].hand.every((card) => card.id.startsWith('hidden'))).toBe(true)
  })

  it('ignores moves out of turn', () => {
    const { lobby, lastTable } = startedTable()
    const before = lastTable(ALEX.userId)!.gameVersion
    lobby.handle(ALEX, { type: 'action', action: { type: 'DRAW_CARD' } })
    expect(lastTable(ALEX.userId)!.gameVersion).toBe(before)
  })

  it('starts the turn time only after the dealt cards have landed', () => {
    const { lastTable } = startedTable()
    const view = lastTable(KIM.userId)!
    const dealMs = calculateTransitionDurationMs(view.game!)
    expect(dealMs).toBeGreaterThan(0)
    expect(view.turnDeadline).toBe(view.serverTime + dealMs + TURN_TIME_MS)
    vi.advanceTimersByTime(TURN_TIME_MS)
    expect(lastTable(KIM.userId)!.game!.currentPlayerIndex).toBe(0)
    vi.advanceTimersByTime(dealMs)
    expect(lastTable(KIM.userId)!.game!.currentPlayerIndex).toBe(1)
  })

  it('adds no flight time when only a seat changes', () => {
    const { lobby, lastTable } = startedTable()
    vi.advanceTimersByTime(5_000)
    lobby.handle(ALEX, { type: 'leave-table' })
    const view = lastTable(KIM.userId)!
    expect(view.turnDeadline).toBe(view.serverTime + TURN_TIME_MS)
  })

  it('lets bots think 1 to 4 seconds after the cards have landed', () => {
    const { lobby, lastTable } = setup()
    lobby.handle(KIM, { type: 'create-table', difficulty: 'medium' })
    lobby.handle(KIM, { type: 'add-bot' })
    lobby.handle(KIM, { type: 'start-round' })
    // Kim lets her time run out until it is the bot's turn.
    for (let step = 0; step < 20 && lastTable(KIM.userId)!.game!.currentPlayerIndex !== 1; step++) {
      vi.advanceTimersByTime(lastTable(KIM.userId)!.turnDeadline! - Date.now())
    }
    const botTurn = lastTable(KIM.userId)!
    expect(botTurn.game!.currentPlayerIndex).toBe(1)
    vi.advanceTimersByTime(calculateTransitionDurationMs(botTurn.game!) + FORCED_THINK_MS.min - 1)
    expect(lastTable(KIM.userId)!.gameVersion).toBe(botTurn.gameVersion)
    vi.advanceTimersByTime(CHOICE_THINK_MS.max)
    expect(lastTable(KIM.userId)!.gameVersion).toBeGreaterThan(botTurn.gameVersion)
  })

  it('gives a disconnected player 60 seconds, then a bot takes over and it counts as a loss', () => {
    const { lobby, lastTable, results, lastMessage } = startedTable()
    lobby.disconnected(ALEX.userId)
    expect(lastTable(KIM.userId)!.seats[1].connected).toBe(false)
    vi.advanceTimersByTime(RECONNECT_GRACE_MS - 1)
    lobby.connected(ALEX)
    expect(lastTable(KIM.userId)!.seats[1].connected).toBe(true)

    lobby.disconnected(ALEX.userId)
    vi.advanceTimersByTime(RECONNECT_GRACE_MS)
    expect(lastTable(KIM.userId)!.seats[1].replacedByBot).toBe(true)
    expect(lastMessage(ALEX.userId)).toEqual({ type: 'left-table', reason: 'replaced' })
    expect(results).toEqual([{ userId: ALEX.userId, won: false }])
  })

  it('plays a full round with bots and records results for the humans', () => {
    const { lobby, lastTable, results } = setup()
    lobby.handle(KIM, { type: 'create-table', difficulty: 'hard' })
    lobby.handle(KIM, { type: 'add-bot' })
    lobby.handle(KIM, { type: 'add-bot' })
    lobby.handle(KIM, { type: 'start-round' })
    // Kim never acts: every own turn runs out, bots play in between, until someone wins.
    for (let step = 0; step < 2000 && lastTable(KIM.userId)!.phase === 'playing'; step++) {
      vi.advanceTimersByTime(1000)
      if (lastTable(KIM.userId)!.game!.currentPlayerIndex === 0)
        vi.advanceTimersByTime(TURN_TIME_MS)
    }
    const final = lastTable(KIM.userId)!
    expect(final.phase).toBe('round-over')
    expect(results).toEqual([{ userId: KIM.userId, won: final.game!.winnerIndex === 0 }])

    lobby.handle(KIM, { type: 'start-round' })
    expect(lastTable(KIM.userId)!.phase).toBe('playing')
  })
})
