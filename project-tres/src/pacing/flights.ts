import { HAND_SIZE } from '../game/setup'
import type { Card, GameEvent, GameState } from '../game/types'
import { DEFAULT_PACING, type Pacing } from './pacing'

/** A place on the table a card can fly from or to. */
export type FlightAnchor =
  | { kind: 'draw-pile' }
  | { kind: 'discard' }
  | { kind: 'seat'; seat: number }
  | { kind: 'hand-card'; cardId: string }

export interface Flight {
  id: string
  /** The card face, or null when the viewer may not see it (an opponent's drawn card). */
  card: Card | null
  from: FlightAnchor
  to: FlightAnchor
  /** Card flies face down and turns over on arrival (cards drawn into the viewer's hand). */
  flipOnArrival: boolean
  delayMs: number
  durationMs: number
}

/** A flight before its start time is known. */
type FlightDraft = Omit<Flight, 'id' | 'delayMs' | 'durationMs'>

/** The flights of one event; they start `staggerMs` after each other. */
interface DraftGroup {
  drafts: FlightDraft[]
  staggerMs: number
}

type DrawEvent = Extract<GameEvent, { type: 'drew' | 'took-penalty' | 'tres-penalty' }>

const DRAW_EVENT_TYPES = new Set<GameEvent['type']>(['drew', 'took-penalty', 'tres-penalty'])

function isDrawEvent(event: GameEvent): event is DrawEvent {
  return DRAW_EVENT_TYPES.has(event.type)
}

/** The viewer sees the face of their own drawn card; opponents' cards fly face down to the seat. */
function createDrawDraft(seat: number, viewer: number, card: Card | undefined): FlightDraft {
  const from: FlightAnchor = { kind: 'draw-pile' }
  if (seat !== viewer || !card) {
    return { card: null, from, to: { kind: 'seat', seat }, flipOnArrival: false }
  }
  return { card, from, to: { kind: 'hand-card', cardId: card.id }, flipOnArrival: true }
}

function createPlayDraft(viewer: number, seat: number, card: Card): FlightDraft {
  const from: FlightAnchor =
    seat === viewer ? { kind: 'hand-card', cardId: card.id } : { kind: 'seat', seat }
  return { card, from, to: { kind: 'discard' }, flipOnArrival: false }
}

/** Seven rounds, one card per seat each round, the same order as `createRoundForSeats` deals. */
function createDealDrafts(next: GameState, viewer: number): FlightDraft[] {
  return Array.from({ length: HAND_SIZE }, (_, round) =>
    next.players.flatMap((player, seat) => {
      const card = player.hand[round]
      return card ? [createDrawDraft(seat, viewer, card)] : []
    }),
  ).flat()
}

function createDrawDrafts(event: DrawEvent, viewer: number, viewerCards: Card[]): FlightDraft[] {
  return Array.from({ length: event.count }, (_, index) =>
    createDrawDraft(event.playerIndex, viewer, viewerCards[index]),
  )
}

/** Cards in the viewer's hand now that were not there before, in hand order. */
function findNewViewerCards(previous: GameState | null, next: GameState, viewer: number): Card[] {
  const before = new Set(previous?.players[viewer]?.hand.map((card) => card.id) ?? [])
  return next.players[viewer].hand.filter((card) => !before.has(card.id))
}

/** Splits the viewer's new cards over the events that drew them, in event order. */
function assignViewerCards(events: GameEvent[], viewer: number, newCards: Card[]): Card[][] {
  let handedOut = 0
  return events.map((event) => {
    if (!isDrawEvent(event) || event.playerIndex !== viewer) return []
    handedOut += event.count
    return newCards.slice(handedOut - event.count, handedOut)
  })
}

interface GroupContext {
  next: GameState
  viewer: number
  pacing: Pacing
}

function createEventGroup(
  event: GameEvent,
  viewerCards: Card[],
  context: GroupContext,
): DraftGroup {
  const { next, viewer, pacing } = context
  if (event.type === 'round-started')
    return { drafts: createDealDrafts(next, viewer), staggerMs: pacing.dealStaggerMs }
  if (event.type === 'played')
    return { drafts: [createPlayDraft(viewer, event.playerIndex, event.card)], staggerMs: 0 }
  if (!isDrawEvent(event)) return { drafts: [], staggerMs: 0 }
  return { drafts: createDrawDrafts(event, viewer, viewerCards), staggerMs: pacing.drawStaggerMs }
}

/** Groups run one after another; within a group the cards start shortly after each other. */
function scheduleGroups(groups: DraftGroup[], pacing: Pacing): Flight[] {
  let groupStart = 0
  const scheduled = groups.flatMap(({ drafts, staggerMs }) => {
    const timed = drafts.map((draft, index) => ({
      ...draft,
      delayMs: groupStart + index * staggerMs,
      durationMs: pacing.flightMs,
    }))
    if (drafts.length > 0) groupStart += (drafts.length - 1) * staggerMs + pacing.flightMs
    return timed
  })
  return scheduled.map((flight, index) => ({ ...flight, id: `flight-${index}` }))
}

/** True if the transition is a fresh deal or follows a known previous state. */
function isAnimatable(previous: GameState | null, next: GameState): boolean {
  if (previous === next) return false
  return previous !== null || next.events.some((event) => event.type === 'round-started')
}

/**
 * Card flights that replay the last transition (`next.events`) for one viewer.
 * Pure: the game state is only read, never changed.
 */
export function planFlights(
  previous: GameState | null,
  next: GameState,
  viewer: number,
  pacing: Pacing,
): Flight[] {
  if (pacing.flightMs <= 0 || !isAnimatable(previous, next)) return []
  const newCards = findNewViewerCards(previous, next, viewer)
  const viewerCards = assignViewerCards(next.events, viewer, newCards)
  const context: GroupContext = { next, viewer, pacing }
  const groups = next.events.map((event, index) =>
    createEventGroup(event, viewerCards[index], context),
  )
  return scheduleGroups(groups, pacing)
}

/** Time until the last card has landed; 0 without flights. */
export function calculateTotalFlightTimeMs(flights: readonly Flight[]): number {
  return flights.reduce((end, flight) => Math.max(end, flight.delayMs + flight.durationMs), 0)
}

/** No seat sees card faces: only the number of cards and events counts for the timing. */
const NEUTRAL_VIEWER = -1
/** Which cards a viewer sees does not change how long the flights take. */
const NO_VIEWER_CARDS: Card[] = []

/**
 * How long the flights of the last transition take, the same for every viewer.
 * The game server uses it to start bot thinking time and turn timers only after the cards landed.
 */
export function calculateTransitionDurationMs(
  next: GameState,
  pacing: Pacing = DEFAULT_PACING,
): number {
  if (pacing.flightMs <= 0) return 0
  const context: GroupContext = { next, viewer: NEUTRAL_VIEWER, pacing }
  const groups = next.events.map((event) => createEventGroup(event, NO_VIEWER_CARDS, context))
  return calculateTotalFlightTimeMs(scheduleGroups(groups, pacing))
}
