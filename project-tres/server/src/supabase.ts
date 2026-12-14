import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { TableUser } from './table'

/** Server-side Supabase access with the secret key: never shipped to a browser. */
export function createSupabaseAdmin(url: string, secretKey: string): SupabaseClient {
  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}

/** Checks a browser's access token with Supabase and loads the display name. */
export async function verifyAccessToken(
  client: SupabaseClient,
  token: string,
): Promise<TableUser | null> {
  const { data, error } = await client.auth.getUser(token)
  if (error || !data.user) return null
  const { data: profile } = await client
    .from('profiles')
    .select('display_name')
    .eq('id', data.user.id)
    .maybeSingle<{ display_name: string }>()
  if (!profile) return null
  return { userId: data.user.id, displayName: profile.display_name }
}

export async function recordMultiplayerResult(
  client: SupabaseClient,
  userId: string,
  won: boolean,
): Promise<void> {
  const { error } = await client.rpc('record_multiplayer_result', { p_user_id: userId, p_won: won })
  if (error) throw new Error(`record_multiplayer_result failed: ${error.message}`)
}
