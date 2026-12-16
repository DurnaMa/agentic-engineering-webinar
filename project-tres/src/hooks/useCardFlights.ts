import { useReducedMotion } from 'motion/react'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react'
import type { GameState } from '../game/types'
import { planFlights, totalFlightTimeMs, type Flight, type FlightAnchor } from '../pacing/flights'
import { NO_FLIGHTS, type Pacing } from '../pacing/pacing'

/** Centre and height of an anchor, relative to the table root (stays valid when the page scrolls). */
export interface AnchorBox {
  x: number
  y: number
  height: number
}

export interface PositionedFlight extends Flight {
  fromBox: AnchorBox
  toBox: AnchorBox
}

export interface CardFlights {
  rootRef: RefObject<HTMLDivElement | null>
  flights: readonly PositionedFlight[]
  /** True while cards are still in the air; the table locks input meanwhile. */
  busy: boolean
  /** Card still in the air: its place in the hand or on the discard pile stays empty. */
  isInFlight: (cardId: string) => boolean
  /** Face-down cards still flying to this seat; its card count shows them only after landing. */
  incomingCount: (seat: number) => number
  onLanded: (flightId: string) => void
}

interface ActiveFlights {
  flights: PositionedFlight[]
  totalMs: number
}

const NO_ACTIVE: ActiveFlights = { flights: [], totalMs: 0 }

function selectorFor(anchor: FlightAnchor): string {
  if (anchor.kind === 'hand-card') return `[data-card-id="${CSS.escape(anchor.cardId)}"]`
  if (anchor.kind === 'seat') return `[data-flight-seat="${anchor.seat}"]`
  return `[data-flight-anchor="${anchor.kind}"]`
}

function boxOf(element: Element, root: DOMRect): AnchorBox {
  const rect = element.getBoundingClientRect()
  return {
    x: rect.left + rect.width / 2 - root.left,
    y: rect.top + rect.height / 2 - root.top,
    height: rect.height,
  }
}

/** Where an anchor is now; a hand card that is gone falls back to the whole hand. */
function measure(root: HTMLElement, anchor: FlightAnchor): AnchorBox {
  const element =
    root.querySelector(selectorFor(anchor)) ?? root.querySelector('[data-flight-anchor="hand"]')
  return element ? boxOf(element, root.getBoundingClientRect()) : { x: 0, y: 0, height: 0 }
}

function measureHand(root: HTMLElement): Map<string, AnchorBox> {
  const rootRect = root.getBoundingClientRect()
  const boxes = new Map<string, AnchorBox>()
  root.querySelectorAll<HTMLElement>('[data-card-id]').forEach((element) => {
    boxes.set(element.dataset.cardId!, boxOf(element, rootRect))
  })
  return boxes
}

/** Played hand cards have already left the DOM, so their start comes from the last render. */
function position(
  flight: Flight,
  root: HTMLElement,
  lastHand: Map<string, AnchorBox>,
): PositionedFlight {
  const { from } = flight
  const fromBox = (from.kind === 'hand-card' && lastHand.get(from.cardId)) || measure(root, from)
  return { ...flight, fromBox, toBox: measure(root, flight.to) }
}

/**
 * Replays every new game state as card flights: plans them from `state.events`, measures where
 * the cards start and land, and reports `busy` until the last card has landed.
 * The game state itself is never delayed or changed.
 */
export function useCardFlights(state: GameState, viewer: number, pacing: Pacing): CardFlights {
  const rootRef = useRef<HTMLDivElement>(null)
  const previousRef = useRef<GameState | null>(null)
  const lastHandRef = useRef(new Map<string, AnchorBox>())
  /** Makes flight ids unique across transitions, so every flight mounts fresh. */
  const generationRef = useRef(0)
  const [active, setActive] = useState<ActiveFlights>(NO_ACTIVE)
  const [landed, setLanded] = useState<ReadonlySet<string>>(new Set())
  const effectivePacing = useReducedMotion() ? NO_FLIGHTS : pacing

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || previousRef.current === state) return
    const planned = planFlights(previousRef.current, state, viewer, effectivePacing)
    previousRef.current = state
    generationRef.current += 1
    const flights = planned.map((flight) => ({
      ...position(flight, root, lastHandRef.current),
      id: `${generationRef.current}-${flight.id}`,
    }))
    lastHandRef.current = measureHand(root)
    setLanded(new Set())
    setActive(flights.length > 0 ? { flights, totalMs: totalFlightTimeMs(flights) } : NO_ACTIVE)
  }, [state, viewer, effectivePacing])

  useEffect(() => {
    if (active.flights.length === 0) return
    const timer = window.setTimeout(() => setActive(NO_ACTIVE), active.totalMs)
    return () => window.clearTimeout(timer)
  }, [active])

  const onLanded = useCallback((flightId: string) => {
    setLanded((before) => new Set(before).add(flightId))
  }, [])

  return useMemo(() => {
    const airborne = active.flights.filter((flight) => !landed.has(flight.id))
    const inFlight = new Set(airborne.flatMap((flight) => (flight.card ? [flight.card.id] : [])))
    return {
      rootRef,
      flights: airborne,
      busy: active.flights.length > 0,
      isInFlight: (cardId: string) => inFlight.has(cardId),
      incomingCount: (seat: number) =>
        airborne.filter((flight) => flight.to.kind === 'seat' && flight.to.seat === seat).length,
      onLanded,
    }
  }, [active, landed, onLanded])
}
