import { DIFFICULTIES, type Difficulty } from '../game/bot'
import { COLORS, type Color, type GameState } from '../game/types'

/**
 * Messages between browser and game server (WebSocket, JSON).
 * Shared by both sides so they cannot drift apart. See ADR 0006.
 */

export const MIN_SEATS = 2
export const MAX_SEATS = 4
export const TABLE_CODE_LENGTH = 6
/** Unambiguous characters only (no 0/O, 1/I/L). */
export const TABLE_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const TURN_TIME_MS = 60_000
export const RECONNECT_GRACE_MS = 60_000

/** A turn action without the seat; the server always uses the sender's own seat. */
export type SeatAction =
  | { type: 'PLAY_CARD'; cardId: string; chosenColor?: Color }
  | { type: 'DRAW_CARD' }
  | { type: 'KEEP_CARD' }
  | { type: 'TAKE_PENALTY' }
  | { type: 'CALL_TRES' }

export type ClientMessage =
  | { type: 'auth'; token: string }
  | { type: 'create-table'; difficulty: Difficulty }
  | { type: 'join-table'; code: string }
  | { type: 'leave-table' }
  | { type: 'add-bot' }
  | { type: 'remove-bot'; seatIndex: number }
  | { type: 'start-round' }
  | { type: 'action'; action: SeatAction }

export type TablePhase = 'lobby' | 'playing' | 'round-over'

export interface SeatInfo {
  name: string
  isBot: boolean
  isHost: boolean
  connected: boolean
  /** A bot plays this seat until the round ends (player left or lost the connection). */
  replacedByBot: boolean
}

export interface TableSnapshot {
  code: string
  phase: TablePhase
  difficulty: Difficulty
  seats: SeatInfo[]
  mySeat: number
  isHost: boolean
  /** Increases with every game transition; the client keeps its state when it is unchanged. */
  gameVersion: number
  /** The game as this seat may see it (other hands hidden); null in the lobby. */
  game: GameState | null
  /** Server time (ms since epoch) when the current human turn runs out; null if no timer. */
  turnDeadline: number | null
  serverTime: number
}

export type ServerErrorCode =
  | 'unauthorized'
  | 'table-not-found'
  | 'table-full'
  | 'table-started'
  | 'not-host'
  | 'invalid-message'
  | 'rate-limited'
  | 'not-enough-players'

export type ServerMessage =
  | { type: 'welcome'; displayName: string }
  | { type: 'table'; table: TableSnapshot }
  | { type: 'left-table'; reason: 'left' | 'closed' | 'replaced' }
  | { type: 'error'; code: ServerErrorCode }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isShortString = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= max

export function normalizeTableCode(code: string): string {
  return code.trim().toUpperCase()
}

export function isValidTableCode(code: string): boolean {
  return (
    code.length === TABLE_CODE_LENGTH && [...code].every((ch) => TABLE_CODE_ALPHABET.includes(ch))
  )
}

function parseSeatAction(value: unknown): SeatAction | null {
  if (!isRecord(value)) return null
  switch (value.type) {
    case 'PLAY_CARD': {
      if (!isShortString(value.cardId, 40)) return null
      if (value.chosenColor === undefined) return { type: 'PLAY_CARD', cardId: value.cardId }
      if (!COLORS.includes(value.chosenColor as Color)) return null
      return { type: 'PLAY_CARD', cardId: value.cardId, chosenColor: value.chosenColor as Color }
    }
    case 'DRAW_CARD':
    case 'KEEP_CARD':
    case 'TAKE_PENALTY':
    case 'CALL_TRES':
      return { type: value.type }
    default:
      return null
  }
}

/** Validates untrusted input from a browser; returns null for anything malformed. */
export function parseClientMessage(raw: string): ClientMessage | null {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(value)) return null
  switch (value.type) {
    case 'auth':
      return isShortString(value.token, 4096) ? { type: 'auth', token: value.token } : null
    case 'create-table':
      return DIFFICULTIES.includes(value.difficulty as Difficulty)
        ? { type: 'create-table', difficulty: value.difficulty as Difficulty }
        : null
    case 'join-table': {
      if (typeof value.code !== 'string') return null
      const code = normalizeTableCode(value.code)
      return isValidTableCode(code) ? { type: 'join-table', code } : null
    }
    case 'remove-bot':
      return Number.isInteger(value.seatIndex)
        ? { type: 'remove-bot', seatIndex: value.seatIndex as number }
        : null
    case 'leave-table':
    case 'add-bot':
    case 'start-round':
      return { type: value.type }
    case 'action': {
      const action = parseSeatAction(value.action)
      return action ? { type: 'action', action } : null
    }
    default:
      return null
  }
}
