import { useState } from 'react'
import { MAX_BOTS, MIN_BOTS } from '../game/setup'
import { CardFace } from './CardView'
import { RulesDialog } from './RulesDialog'
import './StartScreen.scss'

const BOT_OPTIONS = Array.from({ length: MAX_BOTS - MIN_BOTS + 1 }, (_, index) => MIN_BOTS + index)

interface StartScreenProps {
  botCount: number
  onBotCountChange: (count: number) => void
  onStart: () => void
}

export function StartScreen({ botCount, onBotCountChange, onStart }: StartScreenProps) {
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

      <div className="start__actions">
        <button type="button" className="button button--primary button--large" onClick={onStart}>
          Spiel starten
        </button>
        <button type="button" className="button button--ghost" onClick={() => setRulesOpen(true)}>
          Wie spielt man?
        </button>
      </div>
      <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </main>
  )
}
