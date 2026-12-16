import { useReducer, useState } from 'react'
import { useRoundRecording } from '../account/useRoundRecording'
import { gameReducer } from '../game/reducer'
import { createRound, HUMAN_INDEX } from '../game/setup'
import type { GameState } from '../game/types'
import { useBotTurns } from '../hooks/useBotTurns'
import { useCardFlights } from '../hooks/useCardFlights'
import { DEFAULT_PACING, type Pacing } from '../pacing/pacing'
import { DIFFICULTY_LABELS, type Settings } from '../ui/settings'
import { createSeed } from '../ui/seed'
import { describeWinner } from '../ui/texts'
import { GameTable, type TableAction } from './GameTable'
import { Modal } from './Modal'

interface GameScreenProps {
  botCount: number
  settings: Settings
  onSettingsChange: (settings: Settings) => void
  onExit: () => void
  /** Optional fixed start state, e.g. for tests; a fresh random round otherwise. */
  initialState?: GameState
  /** Flight timing; tests can switch flights off. */
  pacing?: Pacing
}

interface RoundOverModalProps {
  state: GameState
  botCount: number
  onExit: () => void
  onNewRound: () => void
}

function RoundOverModal({ state, botCount, onExit, onNewRound }: RoundOverModalProps) {
  return (
    <Modal open={state.phase === 'round-over'} title={describeWinner(state)}>
      <p>Noch eine Runde mit {botCount === 1 ? 'einem Bot' : `${botCount} Bots`}?</p>
      <div className="modal__actions">
        <button type="button" className="button button--ghost" onClick={onExit}>
          Zum Startbildschirm
        </button>
        <button type="button" className="button button--primary" onClick={onNewRound} autoFocus>
          Neue Runde
        </button>
      </div>
    </Modal>
  )
}

/** Local game in the browser: the human on seat 0 against bots. */
export function GameScreen({
  botCount,
  settings,
  onSettingsChange,
  onExit,
  initialState,
  pacing = DEFAULT_PACING,
}: GameScreenProps) {
  const [state, dispatchState] = useReducer(
    gameReducer,
    initialState,
    (preset) => preset ?? createRound(botCount, createSeed()),
  )
  const [rulesOpen, setRulesOpen] = useState(false)
  const recording = useRoundRecording(state, settings.difficulty)
  const flights = useCardFlights(state, HUMAN_INDEX, pacing)
  useBotTurns(state, dispatchState, rulesOpen || flights.busy, settings.difficulty)

  /** Every action of the human goes through here, so an abandoned round can count as lost. */
  const act = (action: TableAction) => {
    recording.markHumanAction()
    dispatchState(action)
  }
  const newRound = () => {
    recording.resetForNewRound()
    dispatchState({ type: 'NEW_ROUND', botCount, seed: createSeed() })
  }
  const exit = () => {
    recording.recordAbort()
    onExit()
  }

  return (
    <GameTable
      state={state}
      viewerIndex={HUMAN_INDEX}
      onAction={act}
      settings={settings}
      onSettingsChange={onSettingsChange}
      brandInfo={`Bots: ${DIFFICULTY_LABELS[settings.difficulty]}`}
      exitLabel="Zum Startbildschirm"
      onExit={exit}
      onRulesOpenChange={setRulesOpen}
      flights={flights}
      roundOverDialog={
        <RoundOverModal state={state} botCount={botCount} onExit={exit} onNewRound={newRound} />
      }
    />
  )
}
