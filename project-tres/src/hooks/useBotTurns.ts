import { useEffect, type Dispatch } from 'react'
import { chooseBotAction, createBotView, type Difficulty } from '../game/bot'
import type { GameAction, GameState } from '../game/types'
import { botThinkTimeMs } from '../pacing/botThinkTime'

/** Lets the current bot move after its thinking time; returns the cleanup that cancels it. */
function scheduleBotMove(
  state: GameState,
  dispatch: Dispatch<GameAction>,
  difficulty: Difficulty,
): () => void {
  const view = createBotView(state, state.currentPlayerIndex)
  const move = () => dispatch(chooseBotAction(view, difficulty))
  const timer = window.setTimeout(move, botThinkTimeMs(view))
  return () => window.clearTimeout(timer)
}

/**
 * Lets bots act after a human-like thinking time, which starts once nothing moves on the table.
 * The reducer alone decides what is legal; this hook only schedules bot decisions.
 */
export function useBotTurns(
  state: GameState,
  dispatch: Dispatch<GameAction>,
  paused: boolean,
  difficulty: Difficulty,
): void {
  useEffect(() => {
    const botsTurn = state.phase === 'playing' && state.players[state.currentPlayerIndex].isBot
    if (paused || !botsTurn) return
    return scheduleBotMove(state, dispatch, difficulty)
  }, [state, dispatch, paused, difficulty])
}
