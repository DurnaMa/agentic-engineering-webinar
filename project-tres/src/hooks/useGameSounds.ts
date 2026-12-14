import { useEffect, useRef } from 'react'
import type { GameState } from '../game/types'
import { playSoundEffect } from '../sound/soundEffects'
import { soundForTransition } from '../sound/soundForTransition'

/** Plays one sound per game transition; toggling the sound never replays the last one. */
export function useGameSounds(state: GameState, enabled: boolean, viewer?: number): void {
  const lastEvents = useRef(state.events)
  useEffect(() => {
    if (lastEvents.current === state.events) return
    lastEvents.current = state.events
    const effect = soundForTransition(state, viewer)
    if (enabled && effect) playSoundEffect(effect)
  }, [state, enabled, viewer])
}
