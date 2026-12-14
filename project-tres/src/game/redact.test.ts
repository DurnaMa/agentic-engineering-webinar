import { describe, expect, it } from 'vitest'
import { redactForViewer } from './redact'
import { createRoundForSeats } from './setup'

const seats = [
  { name: 'Kim', isBot: false },
  { name: 'Alex', isBot: false },
  { name: 'Bot 1', isBot: true },
]

describe('redactForViewer', () => {
  const state = createRoundForSeats(seats, 42)

  it('keeps the own hand and hides every other card', () => {
    const view = redactForViewer(state, 1)
    expect(view.players[1].hand).toEqual(state.players[1].hand)
    const secretIds = new Set([
      ...state.players[0].hand.map((card) => card.id),
      ...state.players[2].hand.map((card) => card.id),
      ...state.drawPile.map((card) => card.id),
    ])
    const json = JSON.stringify(view)
    for (const id of secretIds) expect(json).not.toContain(`"${id}"`)
  })

  it('keeps counts, open cards and seat names', () => {
    const view = redactForViewer(state, 0)
    expect(view.players.map((player) => player.hand.length)).toEqual([7, 7, 7])
    expect(view.drawPile).toHaveLength(state.drawPile.length)
    expect(view.discardPile).toEqual(state.discardPile)
    expect(view.players.map((player) => player.name)).toEqual(['Kim', 'Alex', 'Bot 1'])
    expect(view.rngState).toBe(0)
  })

  it('hides which card another player just drew', () => {
    const drawing = { ...state, currentPlayerIndex: 2, drawnCardId: state.players[2].hand[0].id }
    expect(redactForViewer(drawing, 0).drawnCardId).toBeNull()
    expect(redactForViewer(drawing, 2).drawnCardId).toBe(drawing.drawnCardId)
  })
})
