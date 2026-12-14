import { describe, expect, it } from 'vitest'
import { chooseBotAction, createBotView } from './bot'
import { gameReducer } from './reducer'
import { createRound } from './setup'
import { card, filler, makeState } from './testUtils'
import type { Card, GameState } from './types'

describe('createBotView', () => {
  it('exposes only the own hand and card counts of others', () => {
    const state = makeState([filler(2), filler(3), filler(4)], { currentPlayerIndex: 1 })
    const view = createBotView(state, 1)
    expect(view.hand).toHaveLength(3)
    expect(view.opponentCardCounts).toEqual([2, 4])
    expect(JSON.stringify(view)).not.toContain(state.players[0].hand[0].id)
  })
})

describe('bot heuristic', () => {
  const botTurn = (hand: Card[], overrides: Partial<GameState> = {}) =>
    chooseBotAction(
      createBotView(makeState([filler(2), hand], { currentPlayerIndex: 1, ...overrides }), 1),
    )

  it('stacks on an open penalty, preferring Draw Two over Wild Draw Four', () => {
    const drawTwo = card('green', 'draw-two')
    const wd4 = card('wild', 'wild-draw-four')
    const penalty = { pendingPenalty: 2, discardPile: [card('blue', 'draw-two')] }
    expect(botTurn([wd4, drawTwo], penalty)).toMatchObject({
      type: 'PLAY_CARD',
      cardId: drawTwo.id,
    })
  })

  it('stacks Wild Draw Four with its favourite colour when no Draw Two fits', () => {
    const wd4 = card('wild', 'wild-draw-four')
    const hand = [
      wd4,
      card('yellow', 'number', 1),
      card('yellow', 'number', 2),
      card('blue', 'number', 3),
    ]
    const penalty = { pendingPenalty: 4, discardPile: [card('wild', 'wild-draw-four')] }
    expect(botTurn(hand, penalty)).toMatchObject({ cardId: wd4.id, chosenColor: 'yellow' })
  })

  it('takes the penalty when it cannot stack', () => {
    const penalty = { pendingPenalty: 2, discardPile: [card('red', 'draw-two')] }
    expect(botTurn([card('red', 'number', 3)], penalty)).toEqual({
      type: 'TAKE_PENALTY',
      playerIndex: 1,
    })
  })

  it('prefers coloured special cards over number cards', () => {
    const skip = card('red', 'skip')
    expect(botTurn([card('red', 'number', 1), skip])).toMatchObject({ cardId: skip.id })
  })

  it('keeps the colour it holds most among number cards', () => {
    const blueFive = card('blue', 'number', 5)
    const hand = [
      card('red', 'number', 1),
      blueFive,
      card('blue', 'number', 8),
      card('blue', 'number', 9),
    ]
    expect(botTurn(hand)).toMatchObject({ cardId: blueFive.id })
  })

  it('plays wild cards last and picks its most frequent colour', () => {
    const wild = card('wild', 'wild')
    const hand = [wild, card('green', 'number', 1), card('green', 'number', 2)]
    expect(botTurn(hand)).toMatchObject({ cardId: wild.id, chosenColor: 'green' })
    const withNumber = [wild, card('red', 'number', 1)]
    expect(botTurn(withNumber)).toMatchObject({ cardId: withNumber[1].id })
  })

  it('draws without a playable card', () => {
    expect(botTurn([card('blue', 'number', 1)])).toEqual({ type: 'DRAW_CARD', playerIndex: 1 })
  })

  it('finishes complete bot-only rounds without getting stuck', () => {
    for (let seed = 1; seed <= 30; seed++) {
      let state = createRound(3, seed)
      for (let move = 0; move < 2000 && state.phase === 'playing'; move++) {
        const next = gameReducer(
          state,
          chooseBotAction(createBotView(state, state.currentPlayerIndex)),
        )
        expect(next).not.toBe(state)
        state = next
      }
      expect(state.phase).toBe('round-over')
    }
  })
})

describe('difficulty levels', () => {
  const view = (hand: Card[], overrides: Partial<GameState> = {}, nextHand = filler(5)) =>
    createBotView(
      makeState([filler(5), hand, nextHand], { currentPlayerIndex: 1, ...overrides }),
      1,
    )
  const fixed = (...values: number[]) => {
    let index = 0
    return () => values[index++ % values.length]
  }

  it('easy plays a random fitting card and a random colour', () => {
    const cards = [card('red', 'number', 1), card('red', 'number', 2), card('wild', 'wild')]
    expect(chooseBotAction(view(cards), 'easy', fixed(0))).toMatchObject({ cardId: cards[0].id })
    expect(chooseBotAction(view(cards), 'easy', fixed(0.99, 0.6))).toMatchObject({
      cardId: cards[2].id,
      chosenColor: 'green',
    })
  })

  it('easy stacks only half of the time', () => {
    const drawTwo = card('green', 'draw-two')
    const penalty = { pendingPenalty: 2, discardPile: [card('blue', 'draw-two')] }
    expect(chooseBotAction(view([drawTwo], penalty), 'easy', fixed(0.2, 0))).toMatchObject({
      type: 'PLAY_CARD',
      cardId: drawTwo.id,
    })
    expect(chooseBotAction(view([drawTwo], penalty), 'easy', fixed(0.7))).toEqual({
      type: 'TAKE_PENALTY',
      playerIndex: 1,
    })
  })

  it('hard blocks a next player with at most two cards: draw two, then skip, then +4', () => {
    const number = card('red', 'number', 1)
    const skip = card('red', 'skip')
    const drawTwo = card('red', 'draw-two')
    const wd4 = card('wild', 'wild-draw-four')
    const almostOut = filler(2)
    expect(
      chooseBotAction(view([number, skip, drawTwo, wd4], {}, almostOut), 'hard'),
    ).toMatchObject({
      cardId: drawTwo.id,
    })
    expect(chooseBotAction(view([number, skip, wd4], {}, almostOut), 'hard')).toMatchObject({
      cardId: skip.id,
    })
    expect(chooseBotAction(view([number, wd4], {}, almostOut), 'hard')).toMatchObject({
      cardId: wd4.id,
    })
  })

  it('hard plays like medium when nobody is about to go out', () => {
    const number = card('red', 'number', 1)
    const wd4 = card('wild', 'wild-draw-four')
    expect(chooseBotAction(view([wd4, number]), 'hard')).toMatchObject({ cardId: number.id })
  })

  it('every level only uses public information and finishes full rounds', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      let state = createRound(3, 11)
      for (let move = 0; move < 3000 && state.phase === 'playing'; move++) {
        const action = chooseBotAction(createBotView(state, state.currentPlayerIndex), difficulty)
        state = gameReducer(state, action)
      }
      expect(state.phase).toBe('round-over')
    }
  })
})
