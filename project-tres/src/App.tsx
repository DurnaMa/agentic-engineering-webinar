import { useState } from 'react'
import { GameScreen } from './components/GameScreen'
import { StartScreen } from './components/StartScreen'
import { DEFAULT_BOTS } from './game/setup'

type Screen = 'start' | 'game'

export function App() {
  const [screen, setScreen] = useState<Screen>('start')
  const [botCount, setBotCount] = useState(DEFAULT_BOTS)

  if (screen === 'game') return <GameScreen botCount={botCount} onExit={() => setScreen('start')} />
  return (
    <StartScreen
      botCount={botCount}
      onBotCountChange={setBotCount}
      onStart={() => setScreen('game')}
    />
  )
}
