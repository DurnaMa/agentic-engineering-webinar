import { canCallTres, canDraw, isPlayersTurn } from '../game/rules'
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

function TresButton({ state, onCallTres }: Pick<ActionBarProps, 'state' | 'onCallTres'>) {
  if (state.tresAnnounced === HUMAN_INDEX) {
    return (
      <button type="button" className="button button--tres-done" disabled>
        Tres! gerufen ✓
      </button>
    )
  }
  if (!canCallTres(state, HUMAN_INDEX)) return null
  // After playing the second-to-last card its button disappears, so focus moves to the call;
  // the key remounts the button so autoFocus also applies when it was already shown before.
  const afterPlay = state.tresCall?.playerIndex === HUMAN_INDEX
  return (
    <button
      type="button"
      className="button button--tres"
      onClick={onCallTres}
      autoFocus={afterPlay}
      key={afterPlay ? 'after-play' : 'in-advance'}
    >
      Tres!
    </button>
  )
}

/** Shows exactly the actions the rules currently allow besides playing a card. */
export function ActionBar({ onCallTres, ...props }: ActionBarProps) {
  return (
    <div className="action-bar">
      <MainAction {...props} />
      <TresButton state={props.state} onCallTres={onCallTres} />
    </div>
  )
}
