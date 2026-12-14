import { useEffect, type Dispatch } from 'react'
import { chooseBotAction, createBotView, type Difficulty } from '../game/bot'
import type { GameAction, GameState } from '../game/types'

export const BOT_TURN_DELAY_MS = 1000

/**
 * Lets bots act with a short delay so humans can follow the game.
 * The reducer alone decides what is legal; this hook only schedules bot decisions.
 */
export function useBotTurns(
  state: GameState,
  dispatch: Dispatch<GameAction>,
  paused: boolean,
  difficulty: Difficulty,
): void {
  useEffect(() => {
    const current = state.players[state.currentPlayerIndex]
    if (paused || state.phase !== 'playing' || !current.isBot) return
    const timer = window.setTimeout(() => {
      dispatch(chooseBotAction(createBotView(state, state.currentPlayerIndex), difficulty))
    }, BOT_TURN_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [state, dispatch, paused, difficulty])
}
