import { describe, expect, it } from 'vitest'
import { createBotView } from '../game/bot'
import { card, filler, makeState } from '../game/testUtils'
import { botThinkTimeMs, CHOICE_THINK_MS, FORCED_THINK_MS } from './botThinkTime'

const viewFor = (hand = filler(3)) =>
  createBotView(makeState([filler(3), hand], { currentPlayerIndex: 1 }), 1)

const fitting = (count: number) =>
  Array.from({ length: count }, (_, index) => card('red', 'number', index))

describe('botThinkTimeMs', () => {
  it('thinks briefly when there is nothing to decide', () => {
    const noFit = [card('blue', 'number', 1)]
    expect(botThinkTimeMs(viewFor(noFit), () => 0)).toBe(FORCED_THINK_MS.min)
    expect(botThinkTimeMs(viewFor(noFit), () => 0.999_999)).toBe(FORCED_THINK_MS.max)
  })

  it('stays between 2 and 4 seconds when it has a choice', () => {
    expect(botThinkTimeMs(viewFor(fitting(1)), () => 0)).toBe(CHOICE_THINK_MS.min)
    expect(botThinkTimeMs(viewFor(fitting(9)), () => 0.999_999)).toBe(CHOICE_THINK_MS.max)
  })

  it('thinks longer the more fitting cards it holds', () => {
    const half = () => 0.5
    const one = botThinkTimeMs(viewFor(fitting(1)), half)
    const three = botThinkTimeMs(viewFor(fitting(3)), half)
    const five = botThinkTimeMs(viewFor(fitting(5)), half)
    expect(one).toBeLessThan(three)
    expect(three).toBeLessThan(five)
  })
})
