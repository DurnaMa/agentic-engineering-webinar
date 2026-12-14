import { createClient } from '@supabase/supabase-js'
import { SupabaseAccountService } from './supabaseAccountService'
import type { AccountService } from './types'

/**
 * Builds the account backend from the Vite environment.
 * Without configuration the game runs as guest only (returns null).
 */
export function createAccountService(env: ImportMetaEnv = import.meta.env): AccountService | null {
  const url = env.VITE_SUPABASE_URL?.trim()
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
  if (!url || !key) return null
  return new SupabaseAccountService(createClient(url, key))
}
