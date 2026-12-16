import { HAND_SIZE } from '../game/setup'
import type { Card, GameEvent, GameState } from '../game/types'
import type { Pacing } from './pacing'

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

/** Flights of one event, before their start times are known. */
type FlightDraft = Omit<Flight, 'id' | 'delayMs' | 'durationMs'>

interface PlanContext {
  next: GameState
  viewer: number
  /** Cards that arrived in the viewer's hand in this transition, in arrival order. */
  newViewerCards: Card[]
}

const DRAW_EVENTS = new Set<GameEvent['type']>(['drew', 'took-penalty', 'tres-penalty'])

function drawDraft(seat: number, viewer: number, card: Card | null): FlightDraft {
  const from: FlightAnchor = { kind: 'draw-pile' }
  if (seat !== viewer || card === null) {
    return { card: null, from, to: { kind: 'seat', seat }, flipOnArrival: false }
  }
  return { card, from, to: { kind: 'hand-card', cardId: card.id }, flipOnArrival: true }
}

function drawnCardFor(context: PlanContext, seat: number): Card | null {
  return seat === context.viewer ? (context.newViewerCards.shift() ?? null) : null
}

function playDraft(context: PlanContext, seat: number, card: Card): FlightDraft {
  const from: FlightAnchor =
    seat === context.viewer ? { kind: 'hand-card', cardId: card.id } : { kind: 'seat', seat }
  return { card, from, to: { kind: 'discard' }, flipOnArrival: false }
}

/** Seven rounds, one card per seat each round, the same order as `createRoundForSeats` deals. */
function dealDrafts(context: PlanContext): FlightDraft[] {
  const drafts: FlightDraft[] = []
  for (let round = 0; round < HAND_SIZE; round++) {
    context.next.players.forEach((player, seat) => {
      const card = player.hand[round]
      if (card) drafts.push(drawDraft(seat, context.viewer, seat === context.viewer ? card : null))
    })
  }
  return drafts
}

function draftsForEvent(event: GameEvent, context: PlanContext): FlightDraft[] {
  if (event.type === 'round-started') return dealDrafts(context)
  if (event.type === 'played') return [playDraft(context, event.playerIndex, event.card)]
  if (!DRAW_EVENTS.has(event.type) || !('count' in event)) return []
  const seat = event.playerIndex
  return Array.from({ length: event.count }, () =>
    drawDraft(seat, context.viewer, drawnCardFor(context, seat)),
  )
}

function staggerFor(event: GameEvent, pacing: Pacing): number {
  return event.type === 'round-started' ? pacing.dealStaggerMs : pacing.drawStaggerMs
}

/** Cards in the viewer's hand now that were not there before, in hand order. */
function newCardsOf(previous: GameState | null, next: GameState, viewer: number): Card[] {
  const before = new Set(previous?.players[viewer]?.hand.map((card) => card.id) ?? [])
  return next.players[viewer].hand.filter((card) => !before.has(card.id))
}

/** True if the transition is a fresh deal or follows a known previous state. */
function isAnimatable(previous: GameState | null, next: GameState): boolean {
  if (previous === next) return false
  return previous !== null || next.events.some((event) => event.type === 'round-started')
}

/**
 * Card flights that replay the last transition (`next.events`) for one viewer.
 * Events run one after another; the cards of one event start shortly after each other.
 * Pure: the game state is only read, never changed.
 */
export function planFlights(
  previous: GameState | null,
  next: GameState,
  viewer: number,
  pacing: Pacing,
): Flight[] {
  if (pacing.flightMs <= 0 || !isAnimatable(previous, next)) return []
  const context: PlanContext = { next, viewer, newViewerCards: newCardsOf(previous, next, viewer) }
  const flights: Flight[] = []
  let groupStart = 0
  for (const event of next.events) {
    groupStart = appendGroup(flights, draftsForEvent(event, context), groupStart, {
      stagger: staggerFor(event, pacing),
      pacing,
    })
  }
  return flights
}

/** Adds the flights of one event starting at `groupStart`; returns when the next group starts. */
function appendGroup(
  flights: Flight[],
  drafts: FlightDraft[],
  groupStart: number,
  { stagger, pacing }: { stagger: number; pacing: Pacing },
): number {
  drafts.forEach((draft, index) => {
    flights.push(timed(draft, flights.length, groupStart + index * stagger, pacing))
  })
  if (drafts.length === 0) return groupStart
  return groupStart + (drafts.length - 1) * stagger + pacing.flightMs
}

function timed(draft: FlightDraft, index: number, delayMs: number, pacing: Pacing): Flight {
  return { ...draft, id: `flight-${index}`, delayMs, durationMs: pacing.flightMs }
}

/** Time until the last card has landed; 0 without flights. */
export function totalFlightTimeMs(flights: readonly Flight[]): number {
  return flights.reduce((end, flight) => Math.max(end, flight.delayMs + flight.durationMs), 0)
}
