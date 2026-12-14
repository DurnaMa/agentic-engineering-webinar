import { useState } from 'react'
import { AccountButton } from '../account/AccountButton'
import { DIFFICULTIES } from '../game/bot'
import { MAX_BOTS, MIN_BOTS } from '../game/setup'
import { DIFFICULTY_LABELS, type Settings } from '../ui/settings'
import { CardFace } from './CardView'
import { RulesDialog } from './RulesDialog'
import { SoundToggle } from './SoundToggle'
import './StartScreen.scss'

const BOT_OPTIONS = Array.from({ length: MAX_BOTS - MIN_BOTS + 1 }, (_, index) => MIN_BOTS + index)

interface StartScreenProps {
  botCount: number
  onBotCountChange: (count: number) => void
  settings: Settings
  onSettingsChange: (settings: Settings) => void
  onStart: () => void
  /** Shown only when multiplayer is available (signed in, server configured). */
  onMultiplayer?: () => void
  /** One-off message, e.g. why the player left a table. */
  notice?: string | null
}

function DifficultyPicker({
  settings,
  onSettingsChange,
}: Pick<StartScreenProps, 'settings' | 'onSettingsChange'>) {
  return (
    <fieldset className="segmented">
      <legend className="segmented__legend">Wie stark sollen die Bots spielen?</legend>
      {DIFFICULTIES.map((difficulty) => (
        <label key={difficulty} className="segmented__option">
          <input
            type="radio"
            name="difficulty"
            value={difficulty}
            checked={settings.difficulty === difficulty}
            onChange={() => onSettingsChange({ ...settings, difficulty })}
          />
          <span>{DIFFICULTY_LABELS[difficulty]}</span>
        </label>
      ))}
    </fieldset>
  )
}

export function StartScreen({
  botCount,
  onBotCountChange,
  settings,
  onSettingsChange,
  onStart,
  onMultiplayer,
  notice,
}: StartScreenProps) {
  const [rulesOpen, setRulesOpen] = useState(false)
  return (
    <main className="start">
      <div className="start__fan" aria-hidden="true">
        <CardFace card={{ id: 'deco-1', color: 'red', type: 'number', value: 3 }} />
        <CardFace card={{ id: 'deco-2', color: 'wild', type: 'wild', value: null }} />
        <CardFace card={{ id: 'deco-3', color: 'green', type: 'draw-two', value: null }} />
      </div>
      <h1 className="start__title">tres</h1>
      <p className="start__tagline">
        Das Kartenfarben-Duell. Wer zuerst alle Karten los ist, gewinnt.
      </p>

      {notice && (
        <p className="start-notice" role="status">
          {notice}
        </p>
      )}
      <fieldset className="segmented">
        <legend className="segmented__legend">Gegen wie viele Bots spielst du?</legend>
        {BOT_OPTIONS.map((count) => (
          <label key={count} className="segmented__option">
            <input
              type="radio"
              name="bot-count"
              value={count}
              checked={botCount === count}
              onChange={() => onBotCountChange(count)}
            />
            <span>{count === 1 ? '1 Bot' : `${count} Bots`}</span>
          </label>
        ))}
      </fieldset>
      <DifficultyPicker settings={settings} onSettingsChange={onSettingsChange} />

      <div className="start__actions">
        <button type="button" className="button button--primary button--large" onClick={onStart}>
          Spiel starten
        </button>
        {onMultiplayer && (
          <button
            type="button"
            className="button button--ghost button--large"
            onClick={onMultiplayer}
          >
            Mit Freunden spielen
          </button>
        )}
        <div className="start__secondary">
          <AccountButton />
          <button type="button" className="button button--ghost" onClick={() => setRulesOpen(true)}>
            Wie spielt man?
          </button>
          <SoundToggle
            enabled={settings.soundEnabled}
            onToggle={() => onSettingsChange({ ...settings, soundEnabled: !settings.soundEnabled })}
          />
        </div>
      </div>
      <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </main>
  )
}
