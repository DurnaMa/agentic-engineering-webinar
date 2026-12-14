import { createContext, useContext } from 'react'
import type { AccountProfile, AccountService, GameResult } from './types'

export interface AccountContextValue {
  service: AccountService
  profile: AccountProfile | null
  openAccountDialog: () => void
  /** Records a finished round for the signed-in user; no-op for guests, shows a notice on failure. */
  recordResult: (result: GameResult) => Promise<void>
}

/** null means accounts are not configured: the game runs as guest only. */
export const AccountContext = createContext<AccountContextValue | null>(null)

export function useAccount(): AccountContextValue | null {
  return useContext(AccountContext)
}
