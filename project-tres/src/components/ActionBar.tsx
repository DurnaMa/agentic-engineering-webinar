import { canDraw, isPlayersTurn } from '../game/rules'
import { HUMAN_INDEX } from '../game/setup'
import type { GameState } from '../game/types'

interface ActionBarProps {
  state: GameState
  onDraw: () => void
  onKeep: () => void
  onTakePenalty: () => void
  onCallTres: () => void
}

function MainAction({ state, onDraw, onKeep, onTakePenalty }: Omit<ActionBarProps, 'onCallTres'>) {
  const myTurn = isPlayersTurn(state, HUMAN_INDEX)
  if (myTurn && state.pendingPenalty > 0) {
    return (
      <button type="button" className="button button--danger" onClick={onTakePenalty}>
        Strafe aufnehmen ({state.pendingPenalty} Karten)
      </button>
    )
  }
  if (myTurn && state.drawnCardId !== null) {
    return (
      <button type="button" className="button button--ghost" onClick={onKeep}>
        Behalten
      </button>
    )
  }
  return (
    <button
      type="button"
      className="button button--primary"
      onClick={onDraw}
      disabled={!canDraw(state, HUMAN_INDEX)}
    >
      Karte ziehen
    </button>
  )
}

function isTresWindowOpenForHuman(state: GameState): boolean {
  return state.tresCall?.playerIndex === HUMAN_INDEX && !state.tresCall.called
}

/** Shows exactly the actions the rules currently allow besides playing a card. */
export function ActionBar({ onCallTres, ...props }: ActionBarProps) {
  return (
    <div className="action-bar">
      <MainAction {...props} />
      {isTresWindowOpenForHuman(props.state) && (
        // Focus moves here because the played card's button just disappeared.
        <button type="button" className="button button--tres" onClick={onCallTres} autoFocus>
          Tres!
        </button>
      )}
    </div>
  )
}
