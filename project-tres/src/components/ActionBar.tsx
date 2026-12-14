import { canDraw, isPlayersTurn } from '../game/rules'
import { HUMAN_INDEX } from '../game/setup'
import type { GameState } from '../game/types'

interface ActionBarProps {
  state: GameState
  onDraw: () => void
  onKeep: () => void
  onTakePenalty: () => void
}

/** Shows exactly the actions the rules currently allow besides playing a card. */
export function ActionBar({ state, onDraw, onKeep, onTakePenalty }: ActionBarProps) {
  const myTurn = isPlayersTurn(state, HUMAN_INDEX)
  if (myTurn && state.pendingPenalty > 0) {
    return (
      <div className="action-bar">
        <button type="button" className="button button--danger" onClick={onTakePenalty}>
          Strafe aufnehmen ({state.pendingPenalty} Karten)
        </button>
      </div>
    )
  }
  if (myTurn && state.drawnCardId !== null) {
    return (
      <div className="action-bar">
        <button type="button" className="button button--ghost" onClick={onKeep}>
          Behalten
        </button>
      </div>
    )
  }
  return (
    <div className="action-bar">
      <button
        type="button"
        className="button button--primary"
        onClick={onDraw}
        disabled={!canDraw(state, HUMAN_INDEX)}
      >
        Karte ziehen
      </button>
    </div>
  )
}
