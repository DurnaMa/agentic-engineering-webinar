import { describe, expect, it } from 'vitest'
import { gameReducer } from '../game/reducer'
import { createRound } from '../game/setup'
import { card, filler, makeState } from '../game/testUtils'
import type { GameState } from '../game/types'
import { calculateTotalFlightTimeMs, calculateTransitionDurationMs, planFlights } from './flights'
import { DEFAULT_PACING, NO_FLIGHTS } from './pacing'

const VIEWER = 0
const { flightMs, drawStaggerMs, dealStaggerMs } = DEFAULT_PACING
const plan = (previous: GameState | null, next: GameState) =>
  planFlights(previous, next, VIEWER, DEFAULT_PACING)

describe('planFlights', () => {
  it('flies the viewer’s played card from the hand to the discard pile, face up', () => {
    const red7 = card('red', 'number', 7)
    const before = makeState([[red7, card('blue', 'number', 2)], filler(3)], { events: [] })
    const after = gameReducer(before, { type: 'PLAY_CARD', playerIndex: 0, cardId: red7.id })
    expect(plan(before, after)).toEqual([
      {
        id: 'flight-0',
        card: red7,
        from: { kind: 'hand-card', cardId: red7.id },
        to: { kind: 'discard' },
        flipOnArrival: false,
        delayMs: 0,
        durationMs: flightMs,
      },
    ])
  })

  it('flies a bot card face up from its seat', () => {
    const red3 = card('red', 'number', 3)
    const before = makeState([filler(3), [red3, card('blue', 'number', 1)]], {
      currentPlayerIndex: 1,
      events: [],
    })
    const after = gameReducer(before, { type: 'PLAY_CARD', playerIndex: 1, cardId: red3.id })
    const [flight] = plan(before, after)
    expect(flight).toMatchObject({
      card: red3,
      from: { kind: 'seat', seat: 1 },
      to: { kind: 'discard' },
    })
  })

  it('staggers penalty cards to an opponent face down', () => {
    const before = makeState([filler(3), [card('blue', 'number', 1)]], {
      currentPlayerIndex: 1,
      pendingPenalty: 2,
      events: [],
    })
    const after = gameReducer(before, { type: 'TAKE_PENALTY', playerIndex: 1 })
    const flights = plan(before, after)
    expect(flights.map((f) => [f.card, f.to, f.delayMs])).toEqual([
      [null, { kind: 'seat', seat: 1 }, 0],
      [null, { kind: 'seat', seat: 1 }, drawStaggerMs],
    ])
  })

  it('turns cards drawn into the viewer’s hand over on arrival', () => {
    const before = makeState([[card('blue', 'number', 9)], filler(3)], { events: [] })
    const after = gameReducer(before, { type: 'DRAW_CARD', playerIndex: 0 })
    const drawn = after.players[0].hand.find((c) => !before.players[0].hand.includes(c))!
    expect(plan(before, after)).toMatchObject([
      {
        card: drawn,
        from: { kind: 'draw-pile' },
        to: { kind: 'hand-card', cardId: drawn.id },
        flipOnArrival: true,
      },
    ])
  })

  it('runs events one after another (missed "Tres!" penalty, then the bot move)', () => {
    const red7 = card('red', 'number', 7)
    const bot = card('red', 'number', 1)
    const start = makeState(
      [
        [red7, card('blue', 'number', 2)],
        [bot, ...filler(2)],
      ],
      { events: [] },
    )
    const afterPlay = gameReducer(start, { type: 'PLAY_CARD', playerIndex: 0, cardId: red7.id })
    const afterBot = gameReducer(afterPlay, { type: 'PLAY_CARD', playerIndex: 1, cardId: bot.id })
    const flights = plan(afterPlay, afterBot)
    expect(flights.map((f) => [f.to.kind, f.delayMs])).toEqual([
      ['hand-card', 0],
      ['hand-card', drawStaggerMs],
      ['discard', drawStaggerMs + flightMs],
    ])
    expect(calculateTotalFlightTimeMs(flights)).toBe(drawStaggerMs + 2 * flightMs)
  })

  it('deals seven rounds, one card per seat, into the viewer’s hand in deal order', () => {
    const round = createRound(2, 42)
    const flights = plan(null, round)
    expect(flights).toHaveLength(21)
    expect(flights[0].to).toEqual({ kind: 'hand-card', cardId: round.players[0].hand[0].id })
    expect(flights[1]).toMatchObject({ card: null, to: { kind: 'seat', seat: 1 } })
    expect(flights[20].delayMs).toBe(20 * dealStaggerMs)
  })

  it('plans nothing without flights, for an unchanged state or an unknown start', () => {
    const round = createRound(1, 7)
    expect(planFlights(null, round, VIEWER, NO_FLIGHTS)).toEqual([])
    expect(plan(round, round)).toEqual([])
    expect(plan(null, makeState([filler(2), filler(2)], { events: [] }))).toEqual([])
  })
})

describe('calculateTransitionDurationMs', () => {
  it('matches the planned flights of any viewer', () => {
    const round = createRound(3, 11)
    expect(calculateTransitionDurationMs(round)).toBe(calculateTotalFlightTimeMs(plan(null, round)))
    expect(calculateTransitionDurationMs(round)).toBe(27 * dealStaggerMs + flightMs)
  })

  it('is 0 without flights or without moving cards', () => {
    expect(calculateTransitionDurationMs(createRound(1, 3), NO_FLIGHTS)).toBe(0)
    expect(calculateTransitionDurationMs(makeState([filler(2), filler(2)], { events: [] }))).toBe(0)
  })
})
