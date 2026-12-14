import { isAuthError, type SupabaseClient } from '@supabase/supabase-js'
import { accountError } from './errors'
import { completeStats } from './stats'
import {
  AccountError,
  type AccountErrorCode,
  type AccountEvent,
  type AccountProfile,
  type AccountService,
  type GameResult,
  type SignUpInput,
  type SignUpOutcome,
  type StatsCategory,
  type StatsSnapshot,
} from './types'

const AUTH_ERROR_CODES: Record<string, AccountErrorCode> = {
  invalid_credentials: 'invalid-credentials',
  email_not_confirmed: 'email-not-confirmed',
  user_already_exists: 'email-taken',
  email_exists: 'email-taken',
  weak_password: 'weak-password',
  over_request_rate_limit: 'rate-limited',
  over_email_send_rate_limit: 'rate-limited',
}

/** Maps Supabase/network errors to user-facing account errors. */
function toAccountError(error: unknown): AccountError {
  if (error instanceof AccountError) return error
  if (isAuthError(error)) {
    if (error.status === 0) return accountError('network')
    return accountError(AUTH_ERROR_CODES[error.code ?? ''] ?? 'unknown')
  }
  if (error instanceof TypeError) return accountError('network')
  return accountError('unknown')
}

/** Postgres unique violation on the display name index (race between check and sign-up). */
function isDisplayNameConflict(message: string): boolean {
  return (
    message.includes('profiles_display_name_unique') ||
    message.includes('Database error saving new user')
  )
}

/** Current page without hash/query, used as redirect target for e-mail links. */
function appUrl(): string {
  return window.location.origin + window.location.pathname
}

interface ProfileRow {
  display_name: string
  current_streak: number
  best_streak: number
}

interface StatsRowDb {
  difficulty: StatsCategory
  played: number
  won: number
}

export class SupabaseAccountService implements AccountService {
  private readonly client: SupabaseClient

  constructor(client: SupabaseClient) {
    this.client = client
  }

  async getCurrentProfile(): Promise<AccountProfile | null> {
    const { data } = await this.client.auth.getSession()
    const user = data.session?.user
    if (!user) return null
    const { data: profile, error } = await this.client
      .from('profiles')
      .select('display_name')
      .eq('id', user.id)
      .maybeSingle<Pick<ProfileRow, 'display_name'>>()
    if (error) throw toAccountError(error)
    const displayName = profile?.display_name ?? String(user.user_metadata.display_name ?? '')
    return { id: user.id, email: user.email ?? '', displayName }
  }

  async getAccessToken(): Promise<string | null> {
    const { data } = await this.client.auth.getSession()
    return data.session?.access_token ?? null
  }

  onChange(listener: (event: AccountEvent) => void): () => void {
    const { data } = this.client.auth.onAuthStateChange((event) => {
      // Defer so the listener may call back into Supabase without deadlocking its auth lock.
      if (event === 'PASSWORD_RECOVERY') setTimeout(() => listener('password-recovery'), 0)
      else if (event === 'SIGNED_IN') setTimeout(() => listener('signed-in'), 0)
      else if (event === 'SIGNED_OUT') setTimeout(() => listener('signed-out'), 0)
    })
    return () => data.subscription.unsubscribe()
  }

  async isDisplayNameAvailable(displayName: string): Promise<boolean> {
    const { data, error } = await this.client.rpc('is_display_name_available', {
      p_display_name: displayName,
    })
    if (error) throw toAccountError(error)
    return data === true
  }

  async signUp({ email, password, displayName }: SignUpInput): Promise<SignUpOutcome> {
    if (!(await this.isDisplayNameAvailable(displayName))) throw accountError('display-name-taken')
    const { data, error } = await this.client.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName }, emailRedirectTo: appUrl() },
    })
    if (error) {
      if (isDisplayNameConflict(error.message)) throw accountError('display-name-taken')
      throw toAccountError(error)
    }
    return data.session ? 'signed-in' : 'confirmation-required'
  }

  async signIn(email: string, password: string): Promise<void> {
    const { error } = await this.client.auth.signInWithPassword({ email, password })
    if (error) throw toAccountError(error)
  }

  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut()
    if (error) throw toAccountError(error)
  }

  async requestPasswordReset(email: string): Promise<void> {
    const { error } = await this.client.auth.resetPasswordForEmail(email, { redirectTo: appUrl() })
    if (error) throw toAccountError(error)
  }

  async updatePassword(password: string): Promise<void> {
    const { error } = await this.client.auth.updateUser({ password })
    if (error) throw toAccountError(error)
  }

  async recordResult({ difficulty, won }: GameResult): Promise<void> {
    const { error } = await this.client.rpc('record_game_result', {
      p_difficulty: difficulty,
      p_won: won,
    })
    if (error) throw toAccountError(error)
  }

  async loadStats(): Promise<StatsSnapshot> {
    const [profile, stats] = await Promise.all([
      this.client.from('profiles').select('current_streak, best_streak').maybeSingle<ProfileRow>(),
      this.client.from('player_stats').select('difficulty, played, won').returns<StatsRowDb[]>(),
    ])
    if (profile.error) throw toAccountError(profile.error)
    if (stats.error) throw toAccountError(stats.error)
    return {
      perDifficulty: completeStats(stats.data ?? []),
      currentStreak: profile.data?.current_streak ?? 0,
      bestStreak: profile.data?.best_streak ?? 0,
    }
  }

  async deleteAccount(): Promise<void> {
    const { error } = await this.client.rpc('delete_my_account')
    if (error) throw toAccountError(error)
    // The session's user no longer exists; clear it locally only.
    await this.client.auth.signOut({ scope: 'local' })
  }
}
