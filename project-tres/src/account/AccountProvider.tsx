import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AccountContext, type AccountContextValue } from './AccountContext'
import { AccountDialog } from './AccountDialog'
import { AuthDialog } from './AuthDialog'
import { NewPasswordDialog } from './NewPasswordDialog'
import type { AccountProfile, AccountService, GameResult } from './types'
import './account.scss'

const NOTICE_DURATION_MS = 5000

function useNotice(): [string | null, (message: string) => void] {
  const [notice, setNotice] = useState<string | null>(null)
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), NOTICE_DURATION_MS)
    return () => clearTimeout(timer)
  }, [notice])
  return [notice, setNotice]
}

/** Keeps the signed-in profile in sync with the backend's auth events. */
function useProfile(service: AccountService, onRecovery: () => void) {
  const [profile, setProfile] = useState<AccountProfile | null>(null)
  const latestRequest = useRef(0)
  const refresh = useCallback(() => {
    // Only the newest request may update the profile; a slow older answer must not win.
    const request = ++latestRequest.current
    const apply = (next: AccountProfile | null) => {
      if (request === latestRequest.current) setProfile(next)
    }
    service.getCurrentProfile().then(apply, () => apply(null))
  }, [service])
  useEffect(() => {
    refresh()
    return service.onChange((event) => {
      if (event === 'password-recovery') onRecovery()
      refresh()
    })
  }, [service, refresh, onRecovery])
  return profile
}

type DialogState = 'none' | 'auth' | 'account' | 'new-password'

interface AccountProviderProps {
  service: AccountService | null
  children: ReactNode
}

/** Provides account state to the app and renders the account dialogs and notices. */
export function AccountProvider({ service, children }: AccountProviderProps) {
  if (!service) return <>{children}</>
  return <ConfiguredAccountProvider service={service}>{children}</ConfiguredAccountProvider>
}

function ConfiguredAccountProvider({
  service,
  children,
}: {
  service: AccountService
  children: ReactNode
}) {
  const [dialog, setDialog] = useState<DialogState>('none')
  const [notice, showNotice] = useNotice()
  const openRecovery = useCallback(() => setDialog('new-password'), [])
  const profile = useProfile(service, openRecovery)
  const close = useCallback(() => setDialog('none'), [])

  const recordResult = useCallback(
    async (result: GameResult) => {
      if (!profile) return
      try {
        await service.recordResult(result)
      } catch {
        showNotice('Statistik konnte nicht gespeichert werden.')
      }
    },
    [profile, service, showNotice],
  )

  const value = useMemo<AccountContextValue>(
    () => ({
      service,
      profile,
      openAccountDialog: () => setDialog(profile ? 'account' : 'auth'),
      recordResult,
    }),
    [service, profile, recordResult],
  )

  return (
    <AccountContext.Provider value={value}>
      {children}
      <AuthDialog open={dialog === 'auth' && !profile} service={service} onClose={close} />
      <AccountDialog
        open={dialog === 'account' && profile !== null}
        service={service}
        profile={profile}
        onClose={close}
        onNotice={showNotice}
      />
      <NewPasswordDialog
        open={dialog === 'new-password'}
        service={service}
        onClose={close}
        onNotice={showNotice}
      />
      <p className="account-notice" role="status">
        {notice}
      </p>
    </AccountContext.Provider>
  )
}
