import type { Card } from '../game/types'
import { useId } from 'react'
import { cardHint, cardLabel, cardSymbol } from '../ui/texts'
import { ColorShape } from './ColorShape'
import './CardView.scss'

interface CardFaceProps {
  card: Card
  size?: 'normal' | 'large'
}

function cornerMark(card: Card) {
  return card.color === 'wild' ? '✦' : <ColorShape color={card.color} />
}

/** Visual card face; purely presentational, the label is provided by the parent. */
export function CardFace({ card, size = 'normal' }: CardFaceProps) {
  const symbol = cardSymbol(card)
  return (
    <span className={`card card--${card.color} card--${size}`} aria-hidden="true">
      <span className="card__corner card__corner--top">{cornerMark(card)}</span>
      <span className={`card__symbol ${symbol.length > 1 ? 'card__symbol--wide' : ''}`}>
        {symbol}
      </span>
      <span className="card__corner card__corner--bottom">{cornerMark(card)}</span>
    </span>
  )
}

interface PlayableCardProps {
  card: Card
  playable: boolean
  highlighted: boolean
  onPlay: (card: Card) => void
}

export function PlayableCard({ card, playable, highlighted, onPlay }: PlayableCardProps) {
  const tooltipId = useId()
  const tooltip = cardHint(card)
  const status = `${highlighted ? ', gerade gezogen' : ''}${playable ? '' : ', passt nicht'}`
  return (
    <>
      <button
        type="button"
        className={`hand-card ${highlighted ? 'hand-card--drawn' : ''}`}
        disabled={!playable}
        aria-label={`${cardLabel(card)}${status}`}
        aria-describedby={tooltip ? tooltipId : undefined}
        onClick={() => onPlay(card)}
      >
        <CardFace card={card} />
      </button>
      {tooltip && (
        <span id={tooltipId} className="hand-card__tooltip" aria-hidden="true">
          {tooltip}
        </span>
      )}
    </>
  )
}

export function CardBack({ small = false }: { small?: boolean }) {
  return (
    <span className={`card card--back ${small ? 'card--small' : ''}`} aria-hidden="true">
      <span className="card__logo">tres</span>
    </span>
  )
}
