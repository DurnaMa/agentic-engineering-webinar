import { describe, expect, it } from 'vitest'
import { createDeck, DECK_SIZE } from './deck'
import { createRound, HAND_SIZE } from './setup'

describe('createDeck', () => {
  it('has 108 unique cards with the expected composition', () => {
    const deck = createDeck()
    expect(deck).toHaveLength(DECK_SIZE)
    expect(new Set(deck.map((c) => c.id)).size).toBe(DECK_SIZE)
    expect(deck.filter((c) => c.type === 'number')).toHaveLength(76)
    expect(deck.filter((c) => c.type === 'wild')).toHaveLength(4)
    expect(deck.filter((c) => c.type === 'wild-draw-four')).toHaveLength(4)
    expect(deck.filter((c) => c.color === 'red' && c.value === 0)).toHaveLength(1)
    expect(deck.filter((c) => c.color === 'blue' && c.type === 'skip')).toHaveLength(2)
  })
})

describe('createRound', () => {
  it.each([1, 2, 3])('deals 7 cards to the human and %i bot(s)', (botCount) => {
    const state = createRound(botCount, 7)
    expect(state.players).toHaveLength(botCount + 1)
    state.players.forEach((p) => expect(p.hand).toHaveLength(HAND_SIZE))
    expect(state.players[0].isBot).toBe(false)
    expect(state.discardPile).toHaveLength(1)
    const total =
      state.drawPile.length + state.discardPile.length + state.players.length * HAND_SIZE
    expect(total).toBe(DECK_SIZE)
  })

  it('always starts with a number card and its colour', () => {
    for (let seed = 0; seed < 200; seed++) {
      const state = createRound(2, seed)
      expect(state.discardPile[0].type).toBe('number')
      expect(state.currentColor).toBe(state.discardPile[0].color)
    }
  })

  it('clamps the bot count to 1–3', () => {
    expect(createRound(0, 1).players).toHaveLength(2)
    expect(createRound(9, 1).players).toHaveLength(4)
  })

  it('starts with the human and is deterministic per seed', () => {
    expect(createRound(2, 5).currentPlayerIndex).toBe(0)
    expect(createRound(2, 5)).toEqual(createRound(2, 5))
  })
})
