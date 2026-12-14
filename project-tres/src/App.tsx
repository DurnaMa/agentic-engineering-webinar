import { useState } from 'react'
import { GameScreen } from './components/GameScreen'
import { StartScreen } from './components/StartScreen'
import { DEFAULT_BOTS } from './game/setup'
import { useSettings } from './hooks/useSettings'

type Screen = 'start' | 'game'

export function App() {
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
