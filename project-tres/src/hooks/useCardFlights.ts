import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react'
import type { GameState } from '../game/types'
import {
  anchorSelector,
  HAND_CARD_SELECTOR,
  HAND_SELECTOR,
  readHandCardId,
} from '../pacing/flightAnchors'
import {
  calculateTotalFlightTimeMs,
  planFlights,
  type Flight,
  type FlightAnchor,
} from '../pacing/flights'
import type { Pacing } from '../pacing/pacing'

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
  countIncoming: (seatIndex: number) => number
  onLanded: (flightId: string) => void
  /** The shown state once all its cards have landed; null while cards are flying. */
  settledState: GameState | null
}

export interface CardFlightOptions {
  /** false: the first state is shown as it is, e.g. after reloading in the middle of a round. */
  animateInitial?: boolean
}

interface ActiveFlights {
  /** The game state these flights replay; null before the first state was seen. */
  state: GameState | null
  flights: PositionedFlight[]
  totalMs: number
}

const NO_ACTIVE: ActiveFlights = { state: null, flights: [], totalMs: 0 }
const NONE_LANDED: ReadonlySet<string> = new Set()

function measureBox(element: Element, root: DOMRect): AnchorBox {
  const rect = element.getBoundingClientRect()
  const x = rect.left + rect.width / 2 - root.left
  return { x, y: rect.top + rect.height / 2 - root.top, height: rect.height }
}

/** Where an anchor is now; a hand card that is gone falls back to the whole hand. */
function measureAnchor(root: HTMLElement, anchor: FlightAnchor): AnchorBox | null {
  const element = root.querySelector(anchorSelector(anchor)) ?? root.querySelector(HAND_SELECTOR)
  return element ? measureBox(element, root.getBoundingClientRect()) : null
}

function measureHandCards(root: HTMLElement): Map<string, AnchorBox> {
  const rootRect = root.getBoundingClientRect()
  const boxes = new Map<string, AnchorBox>()
  root.querySelectorAll<HTMLElement>(HAND_CARD_SELECTOR).forEach((element) => {
    const cardId = readHandCardId(element)
    if (cardId) boxes.set(cardId, measureBox(element, rootRect))
  })
  return boxes
}

/**
 * Played hand cards have already left the DOM, so their start comes from the last render.
 * A flight without a measurable start or end is dropped instead of flying from a corner.
 */
function positionFlight(
  flight: Flight,
  root: HTMLElement,
  lastHand: Map<string, AnchorBox>,
): PositionedFlight | null {
  const { from } = flight
  const fromBox =
    (from.kind === 'hand-card' && lastHand.get(from.cardId)) || measureAnchor(root, from)
  const toBox = measureAnchor(root, flight.to)
  return fromBox && toBox ? { ...flight, fromBox, toBox } : null
}

/** Positions all flights; ids get the generation so every transition mounts fresh flights. */
function positionAllFlights(
  planned: Flight[],
  root: HTMLElement,
  lastHand: Map<string, AnchorBox>,
  generation: number,
): PositionedFlight[] {
  return planned
    .map((flight) =>
      positionFlight({ ...flight, id: `${generation}-${flight.id}` }, root, lastHand),
    )
    .filter((flight): flight is PositionedFlight => flight !== null)
}

function toActiveFlights(state: GameState, flights: PositionedFlight[]): ActiveFlights {
  return { state, flights, totalMs: calculateTotalFlightTimeMs(flights) }
}

interface PlanInput {
  previous: GameState | null
  state: GameState
  viewer: number
  pacing: Pacing
  animateInitial: boolean
}

/** Flights for the step from `previous` to `state`; none for a first state that should not move. */
function planTransition({ previous, state, viewer, pacing, animateInitial }: PlanInput): Flight[] {
  if (previous === null && !animateInitial) return []
  return planFlights(previous, state, viewer, pacing)
}

/** Plans and measures the flights of every new game state, right after it was rendered. */
function usePlannedFlights(input: Omit<PlanInput, 'previous'>) {
  const { state, viewer, pacing, animateInitial } = input
  const rootRef = useRef<HTMLDivElement>(null)
  const previousRef = useRef<GameState | null>(null)
  const lastHandRef = useRef(new Map<string, AnchorBox>())
  const generationRef = useRef(0)
  const [active, setActive] = useState<ActiveFlights>(NO_ACTIVE)
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || previousRef.current === state) return
    const planned = planTransition({
      previous: previousRef.current,
      state,
      viewer,
      pacing,
      animateInitial,
    })
    previousRef.current = state
    generationRef.current += 1
    setActive(
      toActiveFlights(
        state,
        positionAllFlights(planned, root, lastHandRef.current, generationRef.current),
      ),
    )
    lastHandRef.current = measureHandCards(root)
  }, [state, viewer, pacing, animateInitial])
  return { rootRef, active, setActive }
}

/** Tracks which flights have landed and ends all flights once the last card is down. */
function useFlightLifecycle(
  active: ActiveFlights,
  setActive: Dispatch<SetStateAction<ActiveFlights>>,
) {
  const [landedFlightIds, setLandedFlightIds] = useState(NONE_LANDED)
  const finish = useCallback(() => {
    setActive((current) => ({ ...current, flights: [], totalMs: 0 }))
    setLandedFlightIds(NONE_LANDED)
  }, [setActive])
  useFlightTimer(active, finish)
  const onLanded = useCallback((flightId: string) => {
    setLandedFlightIds((previousIds) => new Set(previousIds).add(flightId))
  }, [])
  return { landedFlightIds, onLanded }
}

/** Ends the flights once the last card has landed, whatever the animation library reports. */
function useFlightTimer(active: ActiveFlights, finish: () => void) {
  useEffect(() => {
    if (active.flights.length === 0) return
    const timer = window.setTimeout(finish, active.totalMs)
    return () => window.clearTimeout(timer)
  }, [active, finish])
}

function buildCardFlights(
  active: ActiveFlights,
  landedFlightIds: ReadonlySet<string>,
  base: Pick<CardFlights, 'rootRef' | 'onLanded'>,
): CardFlights {
  const airborne = active.flights.filter((flight) => !landedFlightIds.has(flight.id))
  const inFlight = new Set(airborne.flatMap((flight) => (flight.card ? [flight.card.id] : [])))
  const isIncomingTo = (seatIndex: number) => (flight: Flight) =>
    flight.to.kind === 'seat' && flight.to.seat === seatIndex
  const busy = active.flights.length > 0
  return {
    ...base,
    flights: airborne,
    busy,
    settledState: busy ? null : active.state,
    isInFlight: (cardId) => inFlight.has(cardId),
    countIncoming: (seatIndex) => airborne.filter(isIncomingTo(seatIndex)).length,
  }
}

/**
 * Replays every new game state as card flights: plans them from `state.events`, measures where
 * the cards start and land, and reports `busy` until the last card has landed.
 * The game state itself is never delayed or changed.
 */
export function useCardFlights(
  state: GameState,
  viewer: number,
  pacing: Pacing,
  { animateInitial = true }: CardFlightOptions = {},
): CardFlights {
  // Flights always run, also with "reduce motion" in the OS: they show what happens (ADR 0012).
  const { rootRef, active, setActive } = usePlannedFlights({
    state,
    viewer,
    pacing,
    animateInitial,
  })
  const { landedFlightIds, onLanded } = useFlightLifecycle(active, setActive)
  return useMemo(
    () => buildCardFlights(active, landedFlightIds, { rootRef, onLanded }),
    [active, landedFlightIds, rootRef, onLanded],
  )
}
