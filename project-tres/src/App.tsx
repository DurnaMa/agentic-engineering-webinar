import { useState } from 'react'
import { AccountProvider } from './account/AccountProvider'
import { createAccountService } from './account/createAccountService'
import type { AccountService } from './account/types'
import { GameScreen } from './components/GameScreen'
import { StartScreen } from './components/StartScreen'
import { DEFAULT_BOTS } from './game/setup'
import { useSettings } from './hooks/useSettings'

type Screen = 'start' | 'game'

const defaultAccountService = createAccountService()

interface AppProps {
  /** Account backend; Supabase from the environment by default, null for guest-only. */
  accountService?: AccountService | null
}

export function App({ accountService = defaultAccountService }: AppProps) {
  return (
    <AccountProvider service={accountService}>
      <Screens />
    </AccountProvider>
  )
}

function Screens() {
  const [screen, setScreen] = useState<Screen>('start')
  const [botCount, setBotCount] = useState(DEFAULT_BOTS)
  const [settings, setSettings] = useSettings()

  if (screen === 'game') {
    return (
      <GameScreen
        botCount={botCount}
        settings={settings}
        onSettingsChange={setSettings}
        onExit={() => setScreen('start')}
      />
    )
  }
  return (
    <StartScreen
      botCount={botCount}
      onBotCountChange={setBotCount}
      settings={settings}
      onSettingsChange={setSettings}
      onStart={() => setScreen('game')}
    />
  )
}
