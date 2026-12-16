import { topCard } from '../game/rules'
import { HUMAN_INDEX } from '../game/setup'
import { COLORS, type Card, type GameState } from '../game/types'
import { cardCountLabel, cardLabel, COLOR_INFO } from '../ui/texts'
import { CardBack, CardFace, PlayableCard } from './CardView'
import { ColorShape } from './ColorShape'
import './Board.scss'

const MAX_VISIBLE_BACKS = 8

/** Nothing in the air: used by tables without card flights. */
const NONE_IN_FLIGHT = () => false
const NOTHING_INCOMING = () => 0

export function OpponentList({
  state,
  viewerIndex = HUMAN_INDEX,
  incomingCount = NOTHING_INCOMING,
}: {
  state: GameState
  viewerIndex?: number
  /** Cards still flying to a seat; they appear in its hand only after landing. */
  incomingCount?: (seat: number) => number
}) {
  const opponents = state.players
    .map((player, index) => ({ player, index }))
    .filter(({ index }) => index !== viewerIndex)
  return (
    <ul className="opponents" aria-label="Gegner">
      {opponents.map(({ player, index }) => {
        const active = state.phase === 'playing' && state.currentPlayerIndex === index
        const shownCount = player.hand.length - incomingCount(index)
        return (
          <li
            key={index}
            className={`opponent ${active ? 'opponent--active' : ''}`}
            aria-current={active ? 'true' : undefined}
          >
            <span className="opponent__name">{player.name}</span>
            <span className="opponent__backs" aria-hidden="true" data-flight-seat={index}>
              {player.hand.slice(0, Math.min(shownCount, MAX_VISIBLE_BACKS)).map((card) => (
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

/** Top of the discard pile without the cards that are still flying onto it. */
function visibleTop(state: GameState, isInFlight: (cardId: string) => boolean): Card | undefined {
  return state.discardPile.findLast((card) => !isInFlight(card.id))
}

export function TableCenter({
  state,
  isInFlight = NONE_IN_FLIGHT,
}: {
  state: GameState
  /** Cards still in the air are not shown on the pile yet. */
  isInFlight?: (cardId: string) => boolean
}) {
  const top = visibleTop(state, isInFlight) ?? topCard(state)
  const color = COLOR_INFO[state.currentColor]
  return (
    <section className="table" aria-label="Spieltisch">
      <div className="table__pile">
        <span className="table__draw" data-flight-anchor="draw-pile">
          <CardBack />
        </span>
        <span className="table__caption">Stapel: {cardCountLabel(state.drawPile.length)}</span>
      </div>
      <div className="table__pile">
        <span className="table__discard-slot" data-flight-anchor="discard">
          <span
            key={top.id}
            className="table__discard"
            role="img"
            aria-label={`Oberste Karte: ${cardLabel(topCard(state))}`}
          >
            <CardFace card={top} size="large" />
          </span>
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
  /** Cards still flying into the hand keep their slot but stay invisible until they land. */
  isInFlight?: (cardId: string) => boolean
}

export function PlayerHand({
  hand,
  drawnCardId,
  isPlayable,
  onPlay,
  isInFlight = NONE_IN_FLIGHT,
}: PlayerHandProps) {
  return (
    <ul
      className="hand"
      aria-label={`Deine Hand: ${cardCountLabel(hand.length)}`}
      data-flight-anchor="hand"
    >
      {sortHand(hand).map((card) => (
        <li
          key={card.id}
          className={`hand__slot ${isInFlight(card.id) ? 'hand__slot--incoming' : ''}`}
          data-card-id={card.id}
        >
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
