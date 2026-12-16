import { useEffect, type Dispatch } from 'react'
import { chooseBotAction, createBotView, type Difficulty, type RandomSource } from '../game/bot'
import type { GameAction, GameState } from '../game/types'
import { botThinkTimeMs } from '../pacing/botThinkTime'

/**
 * Lets bots act after a human-like thinking time, which starts once nothing moves on the table.
 * The reducer alone decides what is legal; this hook only schedules bot decisions.
 */
export function useBotTurns(
  state: GameState,
  dispatch: Dispatch<GameAction>,
  paused: boolean,
  difficulty: Difficulty,
  random: RandomSource = Math.random,
): void {
  useEffect(() => {
    const current = state.players[state.currentPlayerIndex]
    if (paused || state.phase !== 'playing' || !current.isBot) return
    const view = createBotView(state, state.currentPlayerIndex)
    const timer = window.setTimeout(
      () => dispatch(chooseBotAction(view, difficulty)),
      botThinkTimeMs(view, random),
    )
    return () => window.clearTimeout(timer)
  }, [state, dispatch, paused, difficulty, random])
}
