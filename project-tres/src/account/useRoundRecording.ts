import { useCallback, useEffect, useRef } from 'react'
import type { Difficulty } from '../game/bot'
import { HUMAN_INDEX } from '../game/setup'
import type { GameState } from '../game/types'
import { useAccount } from './AccountContext'

/**
 * Reports each finished round to the statistics once. Leaving a round after the human's
 * first own action counts as a loss (spec 5, Q14), so streaks cannot be protected by quitting.
 */
export function useRoundRecording(state: GameState, difficulty: Difficulty) {
  const recordResult = useAccount()?.recordResult
  const humanActed = useRef(false)
  const recorded = useRef(false)

  useEffect(() => {
    if (state.phase !== 'round-over' || recorded.current) return
    recorded.current = true
    void recordResult?.({ difficulty, won: state.winnerIndex === HUMAN_INDEX })
  }, [state.phase, state.winnerIndex, difficulty, recordResult])

  const markHumanAction = useCallback(() => {
    humanActed.current = true
  }, [])
  const resetForNewRound = useCallback(() => {
    humanActed.current = false
    recorded.current = false
  }, [])
  const recordAbort = useCallback(() => {
    if (!humanActed.current || recorded.current) return
    recorded.current = true
    void recordResult?.({ difficulty, won: false })
  }, [difficulty, recordResult])

  return { markHumanAction, resetForNewRound, recordAbort }
}
