import { startGameServer } from './server'
import { createSupabaseAdmin, recordMultiplayerResult, verifyAccessToken } from './supabase'

function requireEnv(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) {
    console.error(`Missing environment variable ${name} (see server/.env.example)`)
    process.exit(1)
  }
  return value
}

const supabase = createSupabaseAdmin(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SECRET_KEY'))
const allowedOrigins = requireEnv('ALLOWED_ORIGINS')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

const server = await startGameServer({
  port: Number(process.env.PORT ?? 8787),
  allowedOrigins,
  trustProxy: process.env.TRUST_PROXY === '1',
  verifyToken: (token) => verifyAccessToken(supabase, token),
  recordResult: (userId, won) => recordMultiplayerResult(supabase, userId, won),
})
console.log(
  `tres game server listening on port ${server.port}, origins: ${allowedOrigins.join(', ')}`,
)

const shutdown = () => {
  console.log('Shutting down: open tables end without results.')
  void server.close().then(() => process.exit(0))
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
