/** WebSocket address of the game server, e.g. ws://localhost:8787/ws; null hides multiplayer. */
export function gameServerUrl(env: ImportMetaEnv = import.meta.env): string | null {
  return env.VITE_GAME_SERVER_URL?.trim() || null
}

const INVITE_PARAM = 'tisch'
const ACTIVE_TABLE_KEY = 'tres.activeTable'

export function inviteLink(code: string): string {
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = ''
  url.searchParams.set(INVITE_PARAM, code)
  return url.toString()
}

/** Reads and removes the invite code from the address bar (so a reload does not rejoin). */
export function takeInviteCode(): string | null {
  const url = new URL(window.location.href)
  const code = url.searchParams.get(INVITE_PARAM)
  if (!code) return null
  url.searchParams.delete(INVITE_PARAM)
  window.history.replaceState(null, '', url.toString())
  return code
}

/** The table of this browser tab, so a page reload can take the seat again. */
export const activeTable = {
  get: (): string | null => sessionStorage.getItem(ACTIVE_TABLE_KEY),
  set: (code: string) => sessionStorage.setItem(ACTIVE_TABLE_KEY, code),
  clear: () => sessionStorage.removeItem(ACTIVE_TABLE_KEY),
}
