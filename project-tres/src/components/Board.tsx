import { topCard } from '../game/rules'
import { HUMAN_INDEX } from '../game/setup'
import { COLORS, type Card, type GameState } from '../game/types'
import { cardCountLabel, cardLabel, COLOR_INFO } from '../ui/texts'
import { CardBack, CardFace, PlayableCard } from './CardView'
import { ColorShape } from './ColorShape'
import './Board.scss'

const MAX_VISIBLE_BACKS = 8

export function OpponentList({
  state,
  viewerIndex = HUMAN_INDEX,
}: {
  state: GameState
  viewerIndex?: number
}) {
  const opponents = state.players
    .map((player, index) => ({ player, index }))
    .filter(({ index }) => index !== viewerIndex)
  return (
    <ul className="opponents" aria-label="Gegner">
      {opponents.map(({ player, index }) => {
        const active = state.phase === 'playing' && state.currentPlayerIndex === index
        return (
          <li
            key={index}
            className={`opponent ${active ? 'opponent--active' : ''}`}
            aria-current={active ? 'true' : undefined}
          >
            <span className="opponent__name">{player.name}</span>
            <span className="opponent__backs" aria-hidden="true">
              {player.hand.slice(0, MAX_VISIBLE_BACKS).map((card) => (
                <CardBack key={card.id} small />
              ))}
            </span>
            <span className="opponent__count">
              {active ? 'ist dran' : cardCountLabel(player.hand.length)}
              {active && (
                <span className="visually-hidden">, {cardCountLabel(player.hand.length)}</span>
              )}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export function TableCenter({ state }: { state: GameState }) {
  const top = topCard(state)
  const color = COLOR_INFO[state.currentColor]
  return (
    <section className="table" aria-label="Spieltisch">
      <div className="table__pile">
        <CardBack />
        <span className="table__caption">Stapel: {cardCountLabel(state.drawPile.length)}</span>
      </div>
      <div className="table__pile">
        <span
          key={top.id}
          className="table__discard"
          role="img"
          aria-label={`Oberste Karte: ${cardLabel(top)}`}
        >
          <CardFace card={top} size="large" />
        </span>
        <span className={`color-badge color-badge--${state.currentColor}`}>
          <ColorShape color={state.currentColor} /> Farbe: {color.name}
        </span>
      </div>
      <div className="table__meta">
        <span className="table__direction" title="Spielrichtung">
          {state.direction === 1 ? '↻ im Uhrzeigersinn' : '↺ gegen den Uhrzeigersinn'}
        </span>
        {state.pendingPenalty > 0 && (
          <span className="table__penalty">Strafe offen: +{state.pendingPenalty}</span>
        )}
      </div>
    </section>
  )
}

const COLOR_ORDER: Record<Card['color'], number> = {
  ...Object.fromEntries(COLORS.map((c, i) => [c, i])),
  wild: COLORS.length,
} as Record<Card['color'], number>

/** Groups the hand by colour for easier scanning; the game state order is not changed. */
function sortHand(hand: Card[]): Card[] {
  return [...hand].sort(
    (a, b) =>
      COLOR_ORDER[a.color] - COLOR_ORDER[b.color] ||
      (a.value ?? 10) - (b.value ?? 10) ||
      a.type.localeCompare(b.type),
  )
}

interface PlayerHandProps {
  hand: Card[]
  drawnCardId: string | null
  isPlayable: (card: Card) => boolean
  onPlay: (card: Card) => void
}

export function PlayerHand({ hand, drawnCardId, isPlayable, onPlay }: PlayerHandProps) {
  return (
    <ul className="hand" aria-label={`Deine Hand: ${cardCountLabel(hand.length)}`}>
      {sortHand(hand).map((card) => (
        <li key={card.id} className="hand__slot">
          <PlayableCard
            card={card}
            playable={isPlayable(card)}
            highlighted={card.id === drawnCardId}
            onPlay={onPlay}
          />
        </li>
      ))}
    </ul>
  )
}
