import { HUMAN_INDEX } from '../game/setup'
import type { GameEvent, GameState } from '../game/types'
import type { SoundEffect } from './soundEffects'

/** Higher number wins when one transition contains several events. */
const PRIORITY: Record<SoundEffect, number> = {
  draw: 1,
  play: 2,
  tres: 3,
  penalty: 4,
  win: 5,
  lose: 5,
}

function soundForEvent(event: GameEvent): SoundEffect | null {
  switch (event.type) {
    case 'played':
      return 'play'
    case 'drew':
      return 'draw'
    case 'took-penalty':
    case 'tres-penalty':
      return 'penalty'
    case 'tres-called':
      return 'tres'
    default:
      return null
  }
}

/** The single sound that best represents the last transition; null if it should stay silent. */
export function soundForTransition(state: GameState, viewer = HUMAN_INDEX): SoundEffect | null {
  if (state.phase === 'round-over') return state.winnerIndex === viewer ? 'win' : 'lose'
  return state.events
    .map(soundForEvent)
    .filter((effect): effect is SoundEffect => effect !== null)
    .reduce<SoundEffect | null>(
      (best, effect) => (!best || PRIORITY[effect] > PRIORITY[best] ? effect : best),
      null,
    )
}
