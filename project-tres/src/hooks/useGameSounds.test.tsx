import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { card, makeState } from '../game/testUtils'
import { playSoundEffect } from '../sound/soundEffects'
import { useGameSounds } from './useGameSounds'

vi.mock('../sound/soundEffects', () => ({ playSoundEffect: vi.fn<(effect: string) => void>() }))

describe('useGameSounds', () => {
  const start = makeState([[]])
  const afterPlay = makeState([[]], {
    events: [{ type: 'played', playerIndex: 1, card: card('red', 'number', 1), chosenColor: null }],
  })

  it('plays once per transition and stays silent when disabled', () => {
    const { rerender } = renderHook(({ state, enabled }) => useGameSounds(state, enabled), {
      initialProps: { state: start, enabled: true },
    })
    expect(playSoundEffect).not.toHaveBeenCalled()
    rerender({ state: afterPlay, enabled: true })
    expect(playSoundEffect).toHaveBeenCalledWith('play')
    rerender({ state: afterPlay, enabled: false })
    rerender({ state: afterPlay, enabled: true })
    expect(playSoundEffect).toHaveBeenCalledTimes(1)
  })
})
