import { describe, expect, it } from 'vitest'
import { choosePlaceholderBotAction, createBotView } from './bot'
import { gameReducer } from './reducer'
import { createRound } from './setup'
import { card, filler, makeState } from './testUtils'

describe('createBotView', () => {
  it('exposes only the own hand and card counts of others', () => {
    const state = makeState([filler(2), filler(3), filler(4)], { currentPlayerIndex: 1 })
    const view = createBotView(state, 1)
    expect(view.hand).toHaveLength(3)
    expect(view.opponentCardCounts).toEqual([2, 4])
    expect(JSON.stringify(view)).not.toContain(state.players[0].hand[0].id)
  })
})

describe('placeholder bot', () => {
  it('takes an open penalty', () => {
    const state = makeState([filler(2), [card('red', 'draw-two')]], {
      currentPlayerIndex: 1,
      pendingPenalty: 2,
      discardPile: [card('blue', 'draw-two')],
    })
    expect(choosePlaceholderBotAction(createBotView(state, 1))).toEqual({
      type: 'TAKE_PENALTY',
      playerIndex: 1,
    })
  })

  it('plays the first playable card and picks the first colour for wilds', () => {
    const wild = card('wild', 'wild')
    const state = makeState([filler(2), [card('blue', 'number', 1), wild]], {
      currentPlayerIndex: 1,
    })
    expect(choosePlaceholderBotAction(createBotView(state, 1))).toEqual({
      type: 'PLAY_CARD',
      playerIndex: 1,
      cardId: wild.id,
      chosenColor: 'red',
    })
  })

  it('draws without a playable card', () => {
    const state = makeState([filler(2), [card('blue', 'number', 1)]], { currentPlayerIndex: 1 })
    expect(choosePlaceholderBotAction(createBotView(state, 1))).toEqual({
      type: 'DRAW_CARD',
      playerIndex: 1,
    })
  })

  it('finishes complete bot-only rounds without getting stuck', () => {
    for (let seed = 1; seed <= 30; seed++) {
      let state = createRound(3, seed)
      for (let move = 0; move < 2000 && state.phase === 'playing'; move++) {
        const next = gameReducer(
          state,
          choosePlaceholderBotAction(createBotView(state, state.currentPlayerIndex)),
        )
        expect(next).not.toBe(state)
        state = next
      }
      expect(state.phase).toBe('round-over')
    }
  })
})
