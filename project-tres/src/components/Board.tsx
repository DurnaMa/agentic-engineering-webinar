import type { CSSProperties } from 'react'
import { topCard } from '../game/rules'
import { HUMAN_INDEX } from '../game/setup'
import { COLORS, type Card, type GameState } from '../game/types'
import {
  handCardAnchorAttributes,
  seatAnchorAttributes,
  tableAnchorAttributes,
} from '../pacing/flightAnchors'
import { cardCountLabel, cardLabel, COLOR_INFO } from '../ui/texts'
import { CardBack, CardFace, PlayableCard } from './CardView'
import { ColorShape } from './ColorShape'
import './Board.scss'

const MAX_VISIBLE_BACKS = 8

const NONE_IN_FLIGHT = () => false
const NOTHING_INCOMING = () => 0

interface OpponentItemProps {
  state: GameState
  seatIndex: number
  /** Cards still flying to this seat; they appear in its hand only after landing. */
  incomingCount: number
}

function OpponentBacks({ hand, shownCount }: { hand: Card[]; shownCount: number }) {
  return hand
    .slice(0, Math.min(shownCount, MAX_VISIBLE_BACKS))
    .map((card) => <CardBack key={card.id} small />)
}

function OpponentItem({ state, seatIndex, incomingCount }: OpponentItemProps) {
  const player = state.players[seatIndex]
  const active = state.phase === 'playing' && state.currentPlayerIndex === seatIndex
  const countLabel = cardCountLabel(player.hand.length)
  return (
    <li
      className={`opponent ${active ? 'opponent--active' : ''}`}
      aria-current={active || undefined}
    >
      <span className="opponent__name">{player.name}</span>
      <span className="opponent__backs" aria-hidden="true" {...seatAnchorAttributes(seatIndex)}>
        <OpponentBacks hand={player.hand} shownCount={player.hand.length - incomingCount} />
      </span>
      <span className="opponent__count">
        {active ? 'ist dran' : countLabel}
        {active && <span className="visually-hidden">, {countLabel}</span>}
      </span>
    </li>
  )
}

interface OpponentListProps {
  state: GameState
  viewerIndex?: number
  /** Cards still flying to a seat; they appear in its hand only after landing. */
  countIncoming?: (seatIndex: number) => number
}

export function OpponentList({
  state,
  viewerIndex = HUMAN_INDEX,
  countIncoming = NOTHING_INCOMING,
}: OpponentListProps) {
  const seatIndexes = state.players.map((_, seatIndex) => seatIndex)
  return (
    <ul className="opponents" aria-label="Gegner">
      {seatIndexes
        .filter((seatIndex) => seatIndex !== viewerIndex)
        .map((seatIndex) => (
          <OpponentItem
            key={seatIndex}
            state={state}
            seatIndex={seatIndex}
            incomingCount={countIncoming(seatIndex)}
          />
        ))}
    </ul>
  )
}

/** Top of the discard pile without the cards that are still flying onto it. */
function findVisibleTop(state: GameState, isInFlight: (cardId: string) => boolean): Card {
  return state.discardPile.findLast((card) => !isInFlight(card.id)) ?? topCard(state)
}

function DrawPile({ state, highlighted }: { state: GameState; highlighted: boolean }) {
  return (
    <div className="table__pile">
      <span
        className={`table__draw ${highlighted ? 'table__draw--highlighted' : ''}`}
        {...tableAnchorAttributes('draw-pile')}
      >
        <CardBack />
      </span>
      <span className="table__caption">Stapel: {cardCountLabel(state.drawPile.length)}</span>
    </div>
  )
}

/** Shows the landed top card; the label already names the real top card for screen readers. */
function DiscardPile({ state, isInFlight }: Required<Omit<TableCenterProps, 'drawHighlighted'>>) {
  const shownTop = findVisibleTop(state, isInFlight)
  return (
    <div className="table__pile">
      <span className="table__discard-slot" {...tableAnchorAttributes('discard')}>
        <span
          key={shownTop.id}
          className="table__discard"
          role="img"
          aria-label={`Oberste Karte: ${cardLabel(topCard(state))}`}
        >
          <CardFace card={shownTop} size="large" />
        </span>
      </span>
      <span className={`color-badge color-badge--${state.currentColor}`}>
        <ColorShape color={state.currentColor} /> Farbe: {COLOR_INFO[state.currentColor].name}
      </span>
    </div>
  )
}

function TableMeta({ state }: { state: GameState }) {
  return (
    <div className="table__meta">
      <span className="table__direction" title="Spielrichtung">
        {state.direction === 1 ? '↻ im Uhrzeigersinn' : '↺ gegen den Uhrzeigersinn'}
      </span>
      {state.pendingPenalty > 0 && (
        <span className="table__penalty">Strafe offen: +{state.pendingPenalty}</span>
      )}
    </div>
  )
}

interface TableCenterProps {
  state: GameState
  /** Cards still in the air are not shown on the pile yet. */
  isInFlight?: (cardId: string) => boolean
  /** The viewer has to draw: the pile glows. */
  drawHighlighted?: boolean
}

export function TableCenter({
  state,
  isInFlight = NONE_IN_FLIGHT,
  drawHighlighted = false,
}: TableCenterProps) {
  return (
    <section className="table" aria-label="Spieltisch">
      <DrawPile state={state} highlighted={drawHighlighted} />
      <DiscardPile state={state} isInFlight={isInFlight} />
      <TableMeta state={state} />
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

interface HandSlotProps extends Omit<PlayerHandProps, 'hand' | 'isInFlight'> {
  card: Card
  incoming: boolean
}

function HandSlot({ card, incoming, drawnCardId, isPlayable, onPlay }: HandSlotProps) {
  return (
    <li
      className={`hand__slot ${incoming ? 'hand__slot--incoming' : ''}`}
      {...handCardAnchorAttributes(card.id)}
    >
      <PlayableCard
        card={card}
        playable={isPlayable(card)}
        highlighted={card.id === drawnCardId}
        onPlay={onPlay}
      />
    </li>
  )
}

/** On narrow phones a hand with more cards than this is split evenly into two rows. */
const MAX_CARDS_PER_NARROW_ROW = 8

/** Gaps between the cards of one row, so the stylesheet can squeeze them together. */
function countGaps(cardsInRow: number): number {
  return Math.max(1, cardsInRow - 1)
}

/** Lets the stylesheet fit the hand without scrolling (Epic 5). */
function handSizeStyle(cardCount: number): CSSProperties {
  const cardsPerNarrowRow =
    cardCount > MAX_CARDS_PER_NARROW_ROW ? Math.ceil(cardCount / 2) : cardCount
  return {
    '--hand-gaps': countGaps(cardCount),
    '--hand-narrow-gaps': countGaps(cardsPerNarrowRow),
  } as CSSProperties
}

export function PlayerHand({ hand, isInFlight = NONE_IN_FLIGHT, ...slotProps }: PlayerHandProps) {
  return (
    <ul
      className="hand"
      style={handSizeStyle(hand.length)}
      aria-label={`Deine Hand: ${cardCountLabel(hand.length)}`}
      {...tableAnchorAttributes('hand')}
    >
      {sortHand(hand).map((card) => (
        <HandSlot key={card.id} card={card} incoming={isInFlight(card.id)} {...slotProps} />
      ))}
    </ul>
  )
}
