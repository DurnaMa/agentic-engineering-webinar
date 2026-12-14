import { canCallTres, canDraw, isPlayersTurn } from '../game/rules'
import { HUMAN_INDEX } from '../game/setup'
import type { GameState } from '../game/types'

interface ActionBarProps {
  state: GameState
  /** Seat of the person using this screen. */
  viewerIndex?: number
  onDraw: () => void
  onKeep: () => void
  onTakePenalty: () => void
  onCallTres: () => void
}

function MainAction({
  state,
  viewerIndex = HUMAN_INDEX,
  onDraw,
  onKeep,
  onTakePenalty,
}: Omit<ActionBarProps, 'onCallTres'>) {
  const myTurn = isPlayersTurn(state, viewerIndex)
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
      disabled={!canDraw(state, viewerIndex)}
    >
      Karte ziehen
    </button>
  )
}

function TresButton({
  state,
  viewerIndex = HUMAN_INDEX,
  onCallTres,
}: Pick<ActionBarProps, 'state' | 'viewerIndex' | 'onCallTres'>) {
  if (state.tresAnnounced === viewerIndex) {
    return (
      <button type="button" className="button button--tres-done" disabled>
        Tres! gerufen ✓
      </button>
    )
  }
  if (!canCallTres(state, viewerIndex)) return null
  // After playing the second-to-last card its button disappears, so focus moves to the call;
  // the key remounts the button so autoFocus also applies when it was already shown before.
  const afterPlay = state.tresCall?.playerIndex === viewerIndex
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
      <TresButton state={props.state} viewerIndex={props.viewerIndex} onCallTres={onCallTres} />
    </div>
  )
}
