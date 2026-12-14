import { useCallback, useState } from 'react'
import { useAccount } from './account/AccountContext'
import { AccountProvider } from './account/AccountProvider'
import { createAccountService } from './account/createAccountService'
import type { AccountService } from './account/types'
import { GameScreen } from './components/GameScreen'
import { StartScreen } from './components/StartScreen'
import { DEFAULT_BOTS } from './game/setup'
import { useSettings } from './hooks/useSettings'
import type { SocketFactory } from './multiplayer/client'
import { activeTable, gameServerUrl, takeInviteCode } from './multiplayer/config'
import { MultiplayerDialog } from './multiplayer/MultiplayerDialog'
import { OnlineScreen } from './multiplayer/OnlineScreen'
import { isValidTableCode, normalizeTableCode } from './multiplayer/protocol'
import type { TableIntent } from './multiplayer/useMultiplayer'

const defaultAccountService = createAccountService()
const defaultServerUrl = gameServerUrl()
// Read once at startup: the invite link's code is removed from the address bar right away.
const startupInviteCode = takeInviteCode()

interface AppProps {
  /** Account backend; Supabase from the environment by default, null for guest-only. */
  accountService?: AccountService | null
  /** Game server WebSocket URL; from the environment by default, null hides multiplayer. */
  serverUrl?: string | null
  /** Invite code as if opened via link (tests); the address bar by default. */
  inviteCode?: string | null
  createSocket?: SocketFactory
}

export function App({
  accountService = defaultAccountService,
  serverUrl = defaultServerUrl,
  inviteCode = startupInviteCode,
  createSocket,
}: AppProps) {
  return (
    <AccountProvider service={accountService}>
      <Screens serverUrl={serverUrl} inviteCode={inviteCode} createSocket={createSocket} />
    </AccountProvider>
  )
}

/** Invite link first, otherwise the table this tab was seated at before a reload. */
function initialIntent(serverUrl: string | null, inviteCode: string | null): TableIntent | null {
  if (!serverUrl) return null
  const code = normalizeTableCode(inviteCode ?? activeTable.get() ?? '')
  return isValidTableCode(code) ? { type: 'join', code } : null
}

interface ScreensProps {
  serverUrl: string | null
  inviteCode: string | null
  createSocket?: SocketFactory
}

function Screens({ serverUrl, inviteCode, createSocket }: ScreensProps) {
  const account = useAccount()
  const signedIn = Boolean(account?.profile)
  const [playingLocal, setPlayingLocal] = useState(false)
  const [botCount, setBotCount] = useState(DEFAULT_BOTS)
  const [settings, setSettings] = useSettings()
  const [online, setOnline] = useState<TableIntent | null>(null)
  const [pending, setPending] = useState(() => initialIntent(serverUrl, inviteCode))
  const [dialogOpen, setDialogOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const leaveOnline = useCallback((message?: string) => {
    setOnline(null)
    setPending(null)
    setNotice(message ?? null)
  }, [])

  // A pending invite or rejoin starts as soon as someone is signed in.
  const intent = online ?? (signedIn ? pending : null)
  if (serverUrl && intent) {
    return (
      <OnlineScreen
        serverUrl={serverUrl}
        intent={intent}
        settings={settings}
        onSettingsChange={setSettings}
        onExit={leaveOnline}
        createSocket={createSocket}
      />
    )
  }
  if (playingLocal) {
    return (
      <GameScreen
        botCount={botCount}
        settings={settings}
        onSettingsChange={setSettings}
        onExit={() => setPlayingLocal(false)}
      />
    )
  }
  const loginHint =
    pending && !signedIn && account
      ? 'Melde dich an, um dem Tisch deiner Freunde beizutreten.'
      : null
  return (
    <>
      <StartScreen
        botCount={botCount}
        onBotCountChange={setBotCount}
        settings={settings}
        onSettingsChange={setSettings}
        onStart={() => setPlayingLocal(true)}
        onMultiplayer={serverUrl && signedIn ? () => setDialogOpen(true) : undefined}
        notice={loginHint ?? notice}
      />
      <MultiplayerDialog
        open={dialogOpen}
        difficulty={settings.difficulty}
        onClose={() => setDialogOpen(false)}
        onChoose={(chosen) => {
          setDialogOpen(false)
          setNotice(null)
          setOnline(chosen)
        }}
      />
    </>
  )
}
