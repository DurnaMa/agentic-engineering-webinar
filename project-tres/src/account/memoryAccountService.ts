import { accountError } from './errors'
import { completeStats } from './stats'
import type {
  AccountEvent,
  AccountProfile,
  AccountService,
  GameResult,
  SignUpInput,
  SignUpOutcome,
  StatsSnapshot,
} from './types'

interface StoredUser {
  profile: AccountProfile
  password: string
  confirmed: boolean
  stats: StatsSnapshot
}

const emptyStats = (): StatsSnapshot => ({
  perDifficulty: completeStats([]),
  currentStreak: 0,
  bestStreak: 0,
})

/**
 * In-memory account backend with the same rules as the Supabase schema.
 * Used in tests and whenever no Supabase project is configured for local experiments.
 */
export class MemoryAccountService implements AccountService {
  private readonly users = new Map<string, StoredUser>()
  private readonly listeners = new Set<(event: AccountEvent) => void>()
  private currentEmail: string | null = null

  private readonly requireConfirmation: boolean

  /** With confirmation required, sign-up returns 'confirmation-required' like Supabase does. */
  constructor(requireConfirmation = false) {
    this.requireConfirmation = requireConfirmation
  }

  async getCurrentProfile(): Promise<AccountProfile | null> {
    return this.current()?.profile ?? null
  }

  async getAccessToken(): Promise<string | null> {
    const user = this.current()
    return user ? `token-${user.profile.id}` : null
  }

  onChange(listener: (event: AccountEvent) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  async isDisplayNameAvailable(displayName: string): Promise<boolean> {
    const wanted = displayName.toLowerCase()
    return [...this.users.values()].every(
      (user) => user.profile.displayName.toLowerCase() !== wanted,
    )
  }

  async signUp({ email, password, displayName }: SignUpInput): Promise<SignUpOutcome> {
    if (this.users.has(email)) throw accountError('email-taken')
    if (!(await this.isDisplayNameAvailable(displayName))) throw accountError('display-name-taken')
    const profile = { id: `user-${this.users.size + 1}`, email, displayName }
    this.users.set(email, {
      profile,
      password,
      confirmed: !this.requireConfirmation,
      stats: emptyStats(),
    })
    if (this.requireConfirmation) return 'confirmation-required'
    this.signInAs(email)
    return 'signed-in'
  }

  async signIn(email: string, password: string): Promise<void> {
    const user = this.users.get(email)
    if (!user || user.password !== password) throw accountError('invalid-credentials')
    if (!user.confirmed) throw accountError('email-not-confirmed')
    this.signInAs(email)
  }

  async signOut(): Promise<void> {
    this.currentEmail = null
    this.emit('signed-out')
  }

  async requestPasswordReset(): Promise<void> {}

  async updatePassword(password: string): Promise<void> {
    this.requireCurrent().password = password
  }

  async recordResult({ difficulty, won }: GameResult): Promise<void> {
    const stats = this.requireCurrent().stats
    stats.perDifficulty = stats.perDifficulty.map((row) =>
      row.difficulty === difficulty
        ? { ...row, played: row.played + 1, won: row.won + (won ? 1 : 0) }
        : row,
    )
    stats.currentStreak = won ? stats.currentStreak + 1 : 0
    stats.bestStreak = Math.max(stats.bestStreak, stats.currentStreak)
  }

  async loadStats(): Promise<StatsSnapshot> {
    const stats = this.requireCurrent().stats
    return { ...stats, perDifficulty: stats.perDifficulty.map((row) => ({ ...row })) }
  }

  async deleteAccount(): Promise<void> {
    this.users.delete(this.requireCurrent().profile.email)
    await this.signOut()
  }

  /** Test helper: simulates clicking the confirmation link. */
  confirmEmail(email: string): void {
    const user = this.users.get(email)
    if (user) user.confirmed = true
  }

  /** Test helper: simulates arriving via a password-reset link. */
  startPasswordRecovery(email: string): void {
    this.signInAs(email, 'password-recovery')
  }

  private signInAs(email: string, event: AccountEvent = 'signed-in'): void {
    this.currentEmail = email
    this.emit(event)
  }

  private current(): StoredUser | undefined {
    return this.currentEmail ? this.users.get(this.currentEmail) : undefined
  }

  private requireCurrent(): StoredUser {
    const user = this.current()
    if (!user) throw accountError('not-signed-in')
    return user
  }

  private emit(event: AccountEvent): void {
    this.listeners.forEach((listener) => listener(event))
  }
}
