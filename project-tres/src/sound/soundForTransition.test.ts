import { describe, expect, it } from 'vitest'
import { card, makeState } from '../game/testUtils'
import { soundForTransition } from './soundForTransition'

describe('soundForTransition', () => {
  const played = {
    type: 'played',
    playerIndex: 1,
    card: card('red', 'number', 1),
    chosenColor: null,
  } as const

  it('maps single events to sounds', () => {
    expect(soundForTransition(makeState([[]], { events: [played] }))).toBe('play')
    expect(
      soundForTransition(makeState([[]], { events: [{ type: 'drew', playerIndex: 0, count: 1 }] })),
    ).toBe('draw')
    expect(soundForTransition(makeState([[]], { events: [{ type: 'round-started' }] }))).toBeNull()
  })

  it('prefers the most important event of a transition', () => {
    const events = [{ type: 'tres-penalty', playerIndex: 0, count: 2 } as const, played]
    expect(soundForTransition(makeState([[]], { events }))).toBe('penalty')
  })

  it('plays win or lose at the end of a round', () => {
    expect(soundForTransition(makeState([[]], { phase: 'round-over', winnerIndex: 0 }))).toBe('win')
    expect(soundForTransition(makeState([[]], { phase: 'round-over', winnerIndex: 2 }))).toBe(
      'lose',
    )
  })
})
