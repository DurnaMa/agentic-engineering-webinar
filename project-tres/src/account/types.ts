import type { Difficulty } from '../game/bot'

export interface AccountProfile {
  id: string
  email: string
  displayName: string
}

/** Statistics rows: one per bot level plus multiplayer (written by the game server). */
export type StatsCategory = Difficulty | 'multiplayer'

export interface DifficultyStats {
  difficulty: StatsCategory
  played: number
  won: number
}

export interface StatsSnapshot {
  perDifficulty: DifficultyStats[]
  currentStreak: number
  bestStreak: number
}

export interface GameResult {
  difficulty: Difficulty
  won: boolean
}

export interface SignUpInput {
  email: string
  password: string
  displayName: string
}

/** Whether the new account is usable right away or waits for the e-mail confirmation. */
export type SignUpOutcome = 'signed-in' | 'confirmation-required'

export type AccountEvent = 'signed-in' | 'signed-out' | 'password-recovery'

export type AccountErrorCode =
  | 'invalid-credentials'
  | 'email-not-confirmed'
  | 'email-taken'
  | 'display-name-taken'
  | 'weak-password'
  | 'rate-limited'
  | 'not-signed-in'
  | 'network'
  | 'unknown'

/** Errors of the account layer; the message is user-facing German text. */
export class AccountError extends Error {
  readonly code: AccountErrorCode

  constructor(code: AccountErrorCode, message: string) {
    super(message)
    this.name = 'AccountError'
    this.code = code
  }
}

/** Everything the UI needs from an account backend; Supabase in production, in-memory in tests. */
export interface AccountService {
  getCurrentProfile(): Promise<AccountProfile | null>
  /** Short-lived login token for the game server; null when signed out. */
  getAccessToken(): Promise<string | null>
  /** Subscribes to sign-in, sign-out and password-recovery; returns the unsubscribe function. */
  onChange(listener: (event: AccountEvent) => void): () => void
  isDisplayNameAvailable(displayName: string): Promise<boolean>
  signUp(input: SignUpInput): Promise<SignUpOutcome>
  signIn(email: string, password: string): Promise<void>
  signOut(): Promise<void>
  requestPasswordReset(email: string): Promise<void>
  updatePassword(password: string): Promise<void>
  recordResult(result: GameResult): Promise<void>
  loadStats(): Promise<StatsSnapshot>
  deleteAccount(): Promise<void>
}
