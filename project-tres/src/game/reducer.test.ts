import { describe, expect, it } from 'vitest'
import { gameReducer } from './reducer'
import { canCallTres, canDraw, isCardPlayable } from './rules'
import { card, filler, makeState } from './testUtils'

const play = (
  playerIndex: number,
  cardId: string,
  chosenColor?: 'red' | 'yellow' | 'green' | 'blue',
) => ({ type: 'PLAY_CARD', playerIndex, cardId, chosenColor }) as const

describe('matching', () => {
  const state = makeState([[]])
  it.each([
    ['same colour', card('red', 'number', 9), true],
    ['same number', card('blue', 'number', 5), true],
    ['wild', card('wild', 'wild'), true],
    ['wild draw four', card('wild', 'wild-draw-four'), true],
    ['other colour and number', card('blue', 'number', 4), false],
    ['other colour action', card('blue', 'skip'), false],
  ])('%s → %s', (_, candidate, expected) => {
    expect(isCardPlayable(candidate, state)).toBe(expected)
  })

  it('matches action symbols across colours', () => {
    const skipTop = makeState([[]], { discardPile: [card('red', 'skip')] })
    expect(isCardPlayable(card('blue', 'skip'), skipTop)).toBe(true)
  })

  it('ignores unplayable cards and moves of other players', () => {
    const blue4 = card('blue', 'number', 4)
    const red1 = card('red', 'number', 1)
    const state2 = makeState([
      [blue4, ...filler(2)],
      [red1, ...filler(2)],
    ])
    expect(gameReducer(state2, play(0, blue4.id))).toBe(state2)
    expect(gameReducer(state2, play(1, red1.id))).toBe(state2)
  })
})

describe('special cards', () => {
  it('a number card passes the turn to the next player', () => {
    const red1 = card('red', 'number', 1)
    const next = gameReducer(
      makeState([[red1, ...filler(2)], filler(3), filler(3)]),
      play(0, red1.id),
    )
    expect(next.currentPlayerIndex).toBe(1)
    expect(next.discardPile.at(-1)).toEqual(red1)
    expect(next.players[0].hand).toHaveLength(2)
  })

  it('skip jumps over the next player', () => {
    const skip = card('red', 'skip')
    const next = gameReducer(
      makeState([[skip, ...filler(2)], filler(3), filler(3)]),
      play(0, skip.id),
    )
    expect(next.currentPlayerIndex).toBe(2)
  })

  it('reverse flips direction with 3+ players', () => {
    const reverse = card('red', 'reverse')
    const next = gameReducer(
      makeState([[reverse, ...filler(2)], filler(3), filler(3)]),
      play(0, reverse.id),
    )
    expect(next.direction).toBe(-1)
    expect(next.currentPlayerIndex).toBe(2)
  })

  it('reverse acts like skip with 2 players', () => {
    const reverse = card('red', 'reverse')
    const next = gameReducer(makeState([[reverse, ...filler(2)], filler(3)]), play(0, reverse.id))
    expect(next.currentPlayerIndex).toBe(0)
  })

  it('draw two opens a penalty for the next player who then takes it and sits out', () => {
    const drawTwo = card('red', 'draw-two')
    const afterPlay = gameReducer(
      makeState([[drawTwo, ...filler(2)], filler(3), filler(3)]),
      play(0, drawTwo.id),
    )
    expect(afterPlay.pendingPenalty).toBe(2)
    expect(afterPlay.currentPlayerIndex).toBe(1)
    const afterTake = gameReducer(afterPlay, { type: 'TAKE_PENALTY', playerIndex: 1 })
    expect(afterTake.players[1].hand).toHaveLength(5)
    expect(afterTake.pendingPenalty).toBe(0)
    expect(afterTake.currentPlayerIndex).toBe(2)
  })

  it('wild requires a colour and sets it', () => {
    const wild = card('wild', 'wild')
    const state = makeState([[wild, ...filler(2)], filler(3)])
    expect(gameReducer(state, play(0, wild.id))).toBe(state)
    const next = gameReducer(state, play(0, wild.id, 'blue'))
    expect(next.currentColor).toBe('blue')
    expect(isCardPlayable(card('blue', 'number', 3), next)).toBe(true)
    expect(isCardPlayable(card('red', 'number', 3), next)).toBe(false)
  })

  it('wild draw four sets the colour and a penalty of 4', () => {
    const wd4 = card('wild', 'wild-draw-four')
    const next = gameReducer(makeState([[wd4, ...filler(2)], filler(3)]), play(0, wd4.id, 'green'))
    expect(next.currentColor).toBe('green')
    expect(next.pendingPenalty).toBe(4)
    expect(next.currentPlayerIndex).toBe(1)
  })
})

describe('stacking draw cards', () => {
  const penaltyState = (
    top: ReturnType<typeof card>,
    hand: ReturnType<typeof card>[],
    penalty: number,
  ) =>
    makeState([hand, filler(3), filler(3)], {
      discardPile: [top],
      pendingPenalty: penalty,
      currentColor: 'blue',
    })

  it('allows only draw cards with equal or higher penalty, colour-blind', () => {
    const onDrawTwo = penaltyState(card('blue', 'draw-two'), [], 2)
    expect(isCardPlayable(card('red', 'draw-two'), onDrawTwo)).toBe(true)
    expect(isCardPlayable(card('wild', 'wild-draw-four'), onDrawTwo)).toBe(true)
    expect(isCardPlayable(card('blue', 'number', 1), onDrawTwo)).toBe(false)
    expect(isCardPlayable(card('blue', 'skip'), onDrawTwo)).toBe(false)
    expect(isCardPlayable(card('wild', 'wild'), onDrawTwo)).toBe(false)
    const onWd4 = penaltyState(card('wild', 'wild-draw-four'), [], 4)
    expect(isCardPlayable(card('blue', 'draw-two'), onWd4)).toBe(false)
    expect(isCardPlayable(card('wild', 'wild-draw-four'), onWd4)).toBe(true)
  })

  it('adds stacked penalties up (2 + 2 + 4 = 8)', () => {
    const drawTwo = card('red', 'draw-two')
    const wd4 = card('wild', 'wild-draw-four')
    let state = penaltyState(card('blue', 'draw-two'), [drawTwo, ...filler(2)], 2)
    state = {
      ...state,
      players: state.players.map((p, i) => (i === 1 ? { ...p, hand: [wd4, ...filler(2)] } : p)),
    }
    state = gameReducer(state, play(0, drawTwo.id))
    expect(state.pendingPenalty).toBe(4)
    expect(state.currentColor).toBe('red')
    state = gameReducer(state, play(1, wd4.id, 'yellow'))
    expect(state.pendingPenalty).toBe(8)
    expect(state.currentColor).toBe('yellow')
    expect(state.currentPlayerIndex).toBe(2)
  })

  it('does not allow drawing while a penalty is open', () => {
    expect(canDraw(penaltyState(card('blue', 'draw-two'), filler(2), 2), 0)).toBe(false)
  })
})

describe('drawing', () => {
  it('is only possible without a playable card', () => {
    expect(canDraw(makeState([[card('red', 'number', 1)]]), 0)).toBe(false)
    expect(canDraw(makeState([[card('blue', 'number', 1)]]), 0)).toBe(true)
  })

  it('ends the turn when the drawn card does not fit', () => {
    const state = makeState([[card('blue', 'number', 1)], filler(3)], {
      drawPile: [card('green', 'number', 2)],
    })
    const next = gameReducer(state, { type: 'DRAW_CARD', playerIndex: 0 })
    expect(next.players[0].hand).toHaveLength(2)
    expect(next.currentPlayerIndex).toBe(1)
  })

  it('lets a fitting drawn card be played immediately', () => {
    const drawn = card('red', 'number', 8)
    const state = makeState([[card('blue', 'number', 1)], filler(3)], { drawPile: [drawn] })
    const afterDraw = gameReducer(state, { type: 'DRAW_CARD', playerIndex: 0 })
    expect(afterDraw.currentPlayerIndex).toBe(0)
    expect(afterDraw.drawnCardId).toBe(drawn.id)
    const afterPlay = gameReducer(afterDraw, play(0, drawn.id))
    expect(afterPlay.discardPile.at(-1)).toEqual(drawn)
    expect(afterPlay.currentPlayerIndex).toBe(1)
  })

  it('lets a fitting drawn card be kept, ending the turn', () => {
    const drawn = card('red', 'number', 8)
    const state = makeState([[card('blue', 'number', 1)], filler(3)], { drawPile: [drawn] })
    const afterDraw = gameReducer(state, { type: 'DRAW_CARD', playerIndex: 0 })
    const afterKeep = gameReducer(afterDraw, { type: 'KEEP_CARD', playerIndex: 0 })
    expect(afterKeep.players[0].hand).toHaveLength(2)
    expect(afterKeep.currentPlayerIndex).toBe(1)
    expect(afterKeep.drawnCardId).toBeNull()
  })

  it('after drawing only the drawn card is playable', () => {
    const drawn = card('red', 'number', 8)
    const state = makeState([[card('blue', 'number', 1)], filler(3)], { drawPile: [drawn] })
    const afterDraw = gameReducer(state, { type: 'DRAW_CARD', playerIndex: 0 })
    const wild = card('wild', 'wild')
    expect(isCardPlayable(wild, afterDraw)).toBe(false)
  })
})

describe('empty draw pile', () => {
  it('reshuffles the discard pile below the top card', () => {
    const top = card('red', 'number', 5)
    const below = [card('green', 'number', 3), card('yellow', 'number', 2)]
    const state = makeState([[card('blue', 'number', 1)], filler(3)], {
      drawPile: [],
      discardPile: [...below, top],
    })
    const next = gameReducer(state, { type: 'DRAW_CARD', playerIndex: 0 })
    expect(next.discardPile).toEqual([top])
    expect(next.players[0].hand).toHaveLength(2)
    expect(next.drawPile).toHaveLength(1)
  })

  it('ends the turn without drawing when nothing is left', () => {
    const state = makeState([[card('blue', 'number', 1)], filler(3)], { drawPile: [] })
    const next = gameReducer(state, { type: 'DRAW_CARD', playerIndex: 0 })
    expect(next.players[0].hand).toHaveLength(1)
    expect(next.currentPlayerIndex).toBe(1)
  })

  it('draws only what is available for a penalty', () => {
    const state = makeState([filler(2), filler(3)], {
      drawPile: [card('blue', 'number', 1)],
      discardPile: [card('red', 'draw-two')],
      pendingPenalty: 4,
    })
    const next = gameReducer(state, { type: 'TAKE_PENALTY', playerIndex: 0 })
    expect(next.players[0].hand).toHaveLength(3)
    expect(next.pendingPenalty).toBe(0)
    expect(next.events).toEqual([{ type: 'took-penalty', playerIndex: 0, count: 1 }])
  })
})

describe('round end', () => {
  it('playing the last card wins the round', () => {
    const last = card('red', 'number', 2)
    const next = gameReducer(makeState([[last], filler(3)]), play(0, last.id))
    expect(next.phase).toBe('round-over')
    expect(next.winnerIndex).toBe(0)
  })

  it('a final draw card still wins and its penalty is dropped', () => {
    const last = card('red', 'draw-two')
    const next = gameReducer(makeState([[last], filler(3)]), play(0, last.id))
    expect(next.winnerIndex).toBe(0)
    expect(next.pendingPenalty).toBe(0)
  })

  it('rejects further moves after the round ended and NEW_ROUND resets everything', () => {
    const last = card('red', 'number', 2)
    const over = gameReducer(makeState([[last], filler(3)]), play(0, last.id))
    expect(gameReducer(over, { type: 'DRAW_CARD', playerIndex: 1 })).toBe(over)
    const fresh = gameReducer(over, { type: 'NEW_ROUND', botCount: 3, seed: 3 })
    expect(fresh.phase).toBe('playing')
    expect(fresh.winnerIndex).toBeNull()
    expect(fresh.players).toHaveLength(4)
  })
})

describe('"Tres!" call', () => {
  const twoCards = () => [card('red', 'number', 1), card('green', 'number', 9)]

  it('opens a window when the second-to-last card is played', () => {
    const hand = twoCards()
    const next = gameReducer(makeState([hand, filler(3)]), play(0, hand[0].id))
    expect(next.tresCall).toEqual({ playerIndex: 0, called: false })
  })

  it('costs 2 cards when the next turn begins without a call', () => {
    const hand = twoCards()
    const afterPlay = gameReducer(
      makeState([hand, [card('red', 'number', 4), ...filler(2)]]),
      play(0, hand[0].id),
    )
    const nextTurn = gameReducer(afterPlay, { type: 'DRAW_CARD', playerIndex: 1 })
    expect(nextTurn).toBe(afterPlay) // invalid move (bot has a fitting card) does not close the window
    const botPlays = gameReducer(afterPlay, play(1, afterPlay.players[1].hand[0].id))
    expect(botPlays.players[0].hand).toHaveLength(3)
    expect(botPlays.tresCall).toBeNull()
    expect(botPlays.events[0]).toEqual({ type: 'tres-penalty', playerIndex: 0, count: 2 })
  })

  it('costs nothing when called in time', () => {
    const hand = twoCards()
    const afterPlay = gameReducer(
      makeState([hand, [card('red', 'number', 4)], filler(3)]),
      play(0, hand[0].id),
    )
    const called = gameReducer(afterPlay, { type: 'CALL_TRES', playerIndex: 0 })
    expect(called.events.at(-1)).toEqual({ type: 'tres-called', playerIndex: 0 })
    expect(called.events[0]).toMatchObject({ type: 'played' })
    const botPlays = gameReducer(called, play(1, called.players[1].hand[0].id))
    expect(botPlays.players[0].hand).toHaveLength(1)
  })

  it('cannot be called by others or without an open window', () => {
    const hand = twoCards()
    const afterPlay = gameReducer(makeState([hand, filler(3)]), play(0, hand[0].id))
    expect(gameReducer(afterPlay, { type: 'CALL_TRES', playerIndex: 1 })).toBe(afterPlay)
    const fresh = makeState([filler(3), filler(3)])
    expect(gameReducer(fresh, { type: 'CALL_TRES', playerIndex: 0 })).toBe(fresh)
  })

  it('lapses when the hand size changed before the next turn', () => {
    const state = makeState(
      [[card('blue', 'number', 2), ...filler(1)], [card('red', 'number', 4)]],
      {
        tresCall: { playerIndex: 0, called: false },
        currentPlayerIndex: 1,
      },
    )
    const next = gameReducer(state, play(1, state.players[1].hand[0].id))
    expect(next.players[0].hand).toHaveLength(2)
    expect(next.events.some((event) => event.type === 'tres-penalty')).toBe(false)
  })

  it('bots call automatically', () => {
    const hand = twoCards()
    const next = gameReducer(
      makeState([filler(3), hand], { currentPlayerIndex: 1 }),
      play(1, hand[0].id),
    )
    expect(next.tresCall).toEqual({ playerIndex: 1, called: true })
    expect(next.events).toContainEqual({ type: 'tres-called', playerIndex: 1 })
  })
})

describe('"Tres!" in advance (no time pressure)', () => {
  const twoCards = () => [card('red', 'number', 1), card('green', 'number', 9)]

  it('can be called during the own turn with two cards and protects the next play', () => {
    const hand = twoCards()
    const state = makeState([hand, [card('red', 'number', 4), ...filler(2)]])
    expect(canCallTres(state, 0)).toBe(true)
    const announced = gameReducer(state, { type: 'CALL_TRES', playerIndex: 0 })
    expect(announced.tresAnnounced).toBe(0)
    expect(canCallTres(announced, 0)).toBe(false)
    const afterPlay = gameReducer(announced, play(0, hand[0].id))
    expect(afterPlay.tresCall).toEqual({ playerIndex: 0, called: true })
    expect(afterPlay.tresAnnounced).toBeNull()
    const botPlays = gameReducer(afterPlay, play(1, afterPlay.players[1].hand[0].id))
    expect(botPlays.players[0].hand).toHaveLength(1)
  })

  it('is not possible with more than two cards or outside the own turn', () => {
    expect(canCallTres(makeState([filler(3), filler(3)]), 0)).toBe(false)
    expect(canCallTres(makeState([twoCards(), filler(3)], { currentPlayerIndex: 1 }), 0)).toBe(
      false,
    )
  })

  it('expires when the turn ends without going down to one card', () => {
    const state = makeState([[card('blue', 'number', 1), card('blue', 'number', 2)], filler(3)], {
      drawPile: [card('green', 'number', 3)],
    })
    const announced = gameReducer(state, { type: 'CALL_TRES', playerIndex: 0 })
    const afterDraw = gameReducer(announced, { type: 'DRAW_CARD', playerIndex: 0 })
    expect(afterDraw.currentPlayerIndex).toBe(1)
    expect(afterDraw.tresAnnounced).toBeNull()
  })
})
