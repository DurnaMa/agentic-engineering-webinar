import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { card } from '../game/testUtils'
import { PlayerHand } from './Board'

function renderHand(cardCount: number) {
  const hand = Array.from({ length: cardCount }, (_, index) => card('red', 'number', index % 10))
  render(<PlayerHand hand={hand} drawnCardId={null} isPlayable={() => true} onPlay={() => {}} />)
  return screen.getByRole('list', { name: /Deine Hand/ })
}

describe('hand layout on small screens', () => {
  it('keeps a small hand in one row', () => {
    const hand = renderHand(7)
    expect(hand.style.getPropertyValue('--hand-gaps')).toBe('6')
    expect(hand.style.getPropertyValue('--hand-narrow-gaps')).toBe('6')
  })

  it('splits a big hand evenly into two rows on narrow phones', () => {
    const hand = renderHand(15)
    expect(hand.style.getPropertyValue('--hand-gaps')).toBe('14')
    expect(hand.style.getPropertyValue('--hand-narrow-gaps')).toBe('7')
  })

  it('never divides by zero for a single card', () => {
    const hand = renderHand(1)
    expect(hand.style.getPropertyValue('--hand-gaps')).toBe('1')
  })
})
