import {
  chooseBotAction,
  createBotView,
  type Difficulty,
  type RandomSource,
} from '../../src/game/bot'
import { redactForViewer } from '../../src/game/redact'
import { secureSeed, secureShuffle, topUpDrawPile } from './secureDeck'
import { gameReducer } from '../../src/game/reducer'
import { canDraw, isPlayersTurn } from '../../src/game/rules'
import { createDeck } from '../../src/game/deck'
import { createRoundForSeats } from '../../src/game/setup'
import type { GameAction, GameState } from '../../src/game/types'
import { botThinkTimeMs } from '../../src/pacing/botThinkTime'
import { calculateTransitionDurationMs } from '../../src/pacing/flights'
import {
  MAX_SEATS,
  MIN_SEATS,
  RECONNECT_GRACE_MS,
  TURN_TIME_MS,
  type SeatAction,
  type ServerErrorCode,
  type TablePhase,
  type TableSnapshot,
} from '../../src/multiplayer/protocol'

export const TABLE_IDLE_TIMEOUT_MS = 30 * 60_000
/** Safety net: auto moves per timeout, e.g. draw and then keep the drawn card. */
const MAX_AUTO_STEPS = 3

export interface Scheduler {
  now(): number
  setTimeout(callback: () => void, ms: number): unknown
  clearTimeout(handle: unknown): void
}

export interface TableUser {
  userId: string
  displayName: string
}

export interface TableListener {
  /** The table changed; every seated user should get a new snapshot. */
  onUpdate(table: Table): void
  /** A user's seat ended (left, replaced by a bot, or the table closed). */
  onUserRemoved(userId: string, reason: 'left' | 'closed' | 'replaced'): void
  /** A multiplayer round result for the statistics (server-side, trustworthy). */
  onResult(userId: string, won: boolean): void
  onClosed(table: Table): void
}

export interface TableDeps {
  scheduler: Scheduler
  listener: TableListener
  random: RandomSource
}

interface Seat {
  /** null for bots and for players whose seat a bot took over. */
  userId: string | null
  name: string
  isBot: boolean
  connected: boolean
  replacedByBot: boolean
}

type ActionError = ServerErrorCode | null

/**
 * One multiplayer table: lobby, rounds, timers and bots. The game reducer is the only rule
 * authority; this class only decides who may act and when. Pure apart from injected deps.
 */
export class Table {
  readonly code: string
  readonly difficulty: Difficulty
  private seats: Seat[]
  private hostUserId: string
  private phase: TablePhase = 'lobby'
  private game: GameState | null = null
  private gameVersion = 0
  private turnDeadline: number | null = null
  private turnTimer: unknown = null
  private botTimer: unknown = null
  private idleTimer: unknown = null
  private readonly graceTimers = new Map<string, unknown>()
  private closed = false
  private readonly deps: TableDeps

  constructor(code: string, host: TableUser, difficulty: Difficulty, deps: TableDeps) {
    this.code = code
    this.difficulty = difficulty
    this.deps = deps
    this.hostUserId = host.userId
    this.seats = [this.humanSeat(host)]
    this.touch()
  }

  get isClosed(): boolean {
    return this.closed
  }

  hasUser(userId: string): boolean {
    return this.seatIndexOf(userId) !== -1
  }

  userIds(): string[] {
    return this.seats.flatMap((seat) => (seat.userId ? [seat.userId] : []))
  }

  /** Whether this user could join right now, without changing anything. */
  canAccept(userId: string): ActionError {
    if (this.seatIndexOf(userId) !== -1) return null
    if (this.phase !== 'lobby') return 'table-started'
    if (this.seats.length >= MAX_SEATS) return 'table-full'
    return null
  }

  /** Joins a new player, or reconnects one who is still seated. */
  join(user: TableUser): ActionError {
    if (this.seatIndexOf(user.userId) !== -1) {
      this.reconnect(user.userId)
      return null
    }
    const error = this.canAccept(user.userId)
    if (error) return error
    this.seats.push(this.humanSeat(user))
    this.changed()
    return null
  }

  leave(userId: string): void {
    const index = this.seatIndexOf(userId)
    if (index === -1) return
    this.clearGrace(userId)
    this.releaseSeat(index)
    this.deps.listener.onUserRemoved(userId, 'left')
    this.afterSeatChange()
  }

  disconnect(userId: string): void {
    const index = this.seatIndexOf(userId)
    if (index === -1) return
    this.seats[index].connected = false
    this.clearGrace(userId)
    this.graceTimers.set(
      userId,
      this.deps.scheduler.setTimeout(() => this.graceExpired(userId), RECONNECT_GRACE_MS),
    )
    this.changed()
  }

  addBot(userId: string): ActionError {
    if (userId !== this.hostUserId) return 'not-host'
    if (this.phase === 'playing') return 'table-started'
    if (this.seats.length >= MAX_SEATS) return 'table-full'
    const number = this.seats.filter((seat) => seat.isBot).length + 1
    this.seats.push({
      userId: null,
      name: `Bot ${number}`,
      isBot: true,
      connected: true,
      replacedByBot: false,
    })
    this.changed()
    return null
  }

  removeBot(userId: string, seatIndex: number): ActionError {
    if (userId !== this.hostUserId) return 'not-host'
    if (this.phase === 'playing') return 'table-started'
    if (!this.seats[seatIndex]?.isBot) return 'invalid-message'
    this.seats.splice(seatIndex, 1)
    this.changed()
    return null
  }

  startRound(userId: string): ActionError {
    if (userId !== this.hostUserId) return 'not-host'
    if (this.phase === 'playing') return 'table-started'
    // Seats that a bot took over during the last round are freed now.
    this.seats = this.seats.filter((seat) => !seat.replacedByBot)
    if (this.seats.length < MIN_SEATS) return 'not-enough-players'
    this.game = createRoundForSeats(
      this.seats.map((seat) => ({ name: seat.name, isBot: seat.isBot })),
      secureSeed(),
      secureShuffle(createDeck()),
    )
    this.phase = 'playing'
    this.afterTransition()
    return null
  }

  act(userId: string, action: SeatAction): ActionError {
    const index = this.seatIndexOf(userId)
    if (index === -1 || !this.game || this.phase !== 'playing') return 'invalid-message'
    if (this.seats[index].replacedByBot) return 'invalid-message'
    this.apply({ ...action, playerIndex: index } as GameAction)
    return null
  }

  snapshotFor(userId: string): TableSnapshot | null {
    const mySeat = this.seatIndexOf(userId)
    if (mySeat === -1) return null
    return {
      code: this.code,
      phase: this.phase,
      difficulty: this.difficulty,
      seats: this.seats.map((seat) => ({
        name: seat.name,
        isBot: seat.isBot,
        isHost: seat.userId !== null && seat.userId === this.hostUserId,
        connected: seat.connected,
        replacedByBot: seat.replacedByBot,
      })),
      mySeat,
      isHost: userId === this.hostUserId,
      gameVersion: this.gameVersion,
      game: this.game ? redactForViewer(this.game, mySeat) : null,
      turnDeadline: this.turnDeadline,
      serverTime: this.deps.scheduler.now(),
    }
  }

  /** Ends the table, e.g. idle timeout or server shutdown; nobody gets a result. */
  close(): void {
    if (this.closed) return
    this.closed = true
    this.clearTurnTimers()
    this.deps.scheduler.clearTimeout(this.idleTimer)
    this.graceTimers.forEach((timer) => this.deps.scheduler.clearTimeout(timer))
    this.graceTimers.clear()
    for (const userId of this.userIds()) this.deps.listener.onUserRemoved(userId, 'closed')
    this.seats = []
    this.deps.listener.onClosed(this)
  }

  // --- internals -------------------------------------------------------------

  private humanSeat(user: TableUser): Seat {
    return {
      userId: user.userId,
      name: user.displayName,
      isBot: false,
      connected: true,
      replacedByBot: false,
    }
  }

  private seatIndexOf(userId: string): number {
    return this.seats.findIndex((seat) => seat.userId === userId)
  }

  private reconnect(userId: string): void {
    this.clearGrace(userId)
    this.seats[this.seatIndexOf(userId)].connected = true
    this.changed()
  }

  private graceExpired(userId: string): void {
    this.graceTimers.delete(userId)
    const index = this.seatIndexOf(userId)
    if (index === -1) return
    this.releaseSeat(index)
    this.deps.listener.onUserRemoved(userId, 'replaced')
    this.afterSeatChange()
  }

  /** A player gives up the seat: removed in the lobby, played by a bot during a round. */
  private releaseSeat(index: number): void {
    const seat = this.seats[index]
    const userId = seat.userId
    if (this.phase === 'lobby') {
      this.seats.splice(index, 1)
    } else {
      if (this.phase === 'playing' && userId) this.deps.listener.onResult(userId, false)
      seat.userId = null
      seat.replacedByBot = true
      seat.connected = true
      if (this.game) this.game = this.withBotSeat(this.game, index)
    }
    if (userId === this.hostUserId) this.passHost()
  }

  /** The bot taking over also calls "Tres!" automatically, like every bot. */
  private withBotSeat(game: GameState, index: number): GameState {
    return {
      ...game,
      players: game.players.map((player, i) =>
        i === index ? { ...player, name: `${player.name} (Bot)`, isBot: true } : player,
      ),
    }
  }

  private passHost(): void {
    const next = this.seats.find((seat) => seat.userId !== null)
    if (next?.userId) this.hostUserId = next.userId
  }

  private afterSeatChange(): void {
    if (!this.seats.some((seat) => seat.userId !== null)) return this.close()
    if (this.phase === 'playing') this.scheduleNextMove()
    this.changed()
  }

  private apply(action: GameAction): void {
    if (!this.game) return
    const current = topUpDrawPile(this.game)
    const next = gameReducer(current, action)
    if (next === current) return // invalid move: nothing happens
    this.game = next
    this.afterTransition()
  }

  private afterTransition(): void {
    this.gameVersion++
    if (this.game?.phase === 'round-over') this.finishRound()
    // Browsers first show the card flights of this move; time only counts after they landed.
    else this.scheduleNextMove(calculateTransitionDurationMs(this.game!))
    this.changed()
  }

  private finishRound(): void {
    this.phase = 'round-over'
    this.clearTurnTimers()
    const winner = this.game?.winnerIndex
    this.seats.forEach((seat, index) => {
      if (seat.userId && !seat.replacedByBot)
        this.deps.listener.onResult(seat.userId, index === winner)
    })
  }

  /** `flightsMs`: card flights still to show first; 0 when no move happened (seat changes). */
  private scheduleNextMove(flightsMs = 0): void {
    this.clearTurnTimers()
    const game = this.game
    if (!game || game.phase !== 'playing') return
    const index = game.currentPlayerIndex
    const seat = this.seats[index]
    if (seat.isBot || seat.replacedByBot) return this.scheduleBotMove(game, index, flightsMs)
    const turnMs = flightsMs + TURN_TIME_MS
    this.turnDeadline = this.deps.scheduler.now() + turnMs
    this.turnTimer = this.deps.scheduler.setTimeout(() => this.turnExpired(index), turnMs)
  }

  /** Bots think like people at the table (same timing as against bots in the browser). */
  private scheduleBotMove(game: GameState, index: number, flightsMs: number): void {
    const thinkMs = botThinkTimeMs(createBotView(game, index), this.deps.random)
    this.botTimer = this.deps.scheduler.setTimeout(() => this.botMove(index), flightsMs + thinkMs)
  }

  private botMove(index: number): void {
    if (!this.game || this.game.currentPlayerIndex !== index) return
    const view = createBotView(this.game, index)
    this.apply(chooseBotAction(view, this.difficulty, this.deps.random))
  }

  /** Time is up: take the penalty, or draw (and keep), else move like a medium bot. */
  private turnExpired(index: number): void {
    for (let step = 0; step < MAX_AUTO_STEPS; step++) {
      const game = this.game
      if (!game || game.phase !== 'playing' || !isPlayersTurn(game, index)) return
      this.apply(this.timeoutAction(game, index))
    }
  }

  private timeoutAction(game: GameState, index: number): GameAction {
    if (game.pendingPenalty > 0) return { type: 'TAKE_PENALTY', playerIndex: index }
    if (game.drawnCardId !== null) return { type: 'KEEP_CARD', playerIndex: index }
    if (canDraw(game, index)) return { type: 'DRAW_CARD', playerIndex: index }
    return chooseBotAction(createBotView(game, index), 'medium', this.deps.random)
  }

  private clearTurnTimers(): void {
    this.deps.scheduler.clearTimeout(this.turnTimer)
    this.deps.scheduler.clearTimeout(this.botTimer)
    this.turnTimer = null
    this.botTimer = null
    this.turnDeadline = null
  }

  private clearGrace(userId: string): void {
    const timer = this.graceTimers.get(userId)
    if (timer !== undefined) this.deps.scheduler.clearTimeout(timer)
    this.graceTimers.delete(userId)
  }

  private changed(): void {
    if (this.closed) return
    this.touch()
    this.deps.listener.onUpdate(this)
  }

  /** Any activity restarts the idle timeout. */
  private touch(): void {
    this.deps.scheduler.clearTimeout(this.idleTimer)
    this.idleTimer = this.deps.scheduler.setTimeout(() => this.close(), TABLE_IDLE_TIMEOUT_MS)
  }
}
