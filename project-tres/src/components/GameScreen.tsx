import { useCallback, useEffect, useReducer, useRef, useState, type RefObject } from 'react'
import { AccountButton } from '../account/AccountButton'
import { useRoundRecording } from '../account/useRoundRecording'
import { gameReducer } from '../game/reducer'
import { isCardPlayable, isPlayersTurn } from '../game/rules'
import { createRound, HUMAN_INDEX } from '../game/setup'
import type { Card, Color, GameAction, GameState } from '../game/types'
import { useBotTurns } from '../hooks/useBotTurns'
import { useGameSounds } from '../hooks/useGameSounds'
import { DIFFICULTY_LABELS, type Settings } from '../ui/settings'
import { createSeed } from '../ui/seed'
import { describeEvent, describeTurn, describeWinner } from '../ui/texts'
import { ActionBar } from './ActionBar'
import { OpponentList, PlayerHand, TableCenter } from './Board'
import { ColorPickerDialog } from './ColorPickerDialog'
import { Modal } from './Modal'
import { RulesDialog } from './RulesDialog'
import { SoundToggle } from './SoundToggle'

/**
 * Keyboard support: the played card's button disappears and focus would fall back to <body>.
 * When the human's turn starts and nothing is focused, focus the first enabled action.
 */
function useFocusOnTurnStart(myTurn: boolean, areaRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!myTurn || document.activeElement !== document.body) return
    areaRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
  }, [myTurn, areaRef])
}

interface GameScreenProps {
  botCount: number
  settings: Settings
  onSettingsChange: (settings: Settings) => void
  onExit: () => void
  /** Optional fixed start state, e.g. for tests; a fresh random round otherwise. */
  initialState?: GameState
}

export function GameScreen({
  botCount,
  settings,
  onSettingsChange,
  onExit,
  initialState,
}: GameScreenProps) {
  const [state, dispatchState] = useReducer(
    gameReducer,
    initialState,
    (preset) => preset ?? createRound(botCount, createSeed()),
  )
  const [rulesOpen, setRulesOpen] = useState(false)
  const [wildCardId, setWildCardId] = useState<string | null>(null)
  const recording = useRoundRecording(state, settings.difficulty)
  /** Every action of the human goes through here, so an abandoned round can count as lost. */
  const dispatch = (action: GameAction) => {
    recording.markHumanAction()
    dispatchState(action)
  }
  useBotTurns(state, dispatchState, rulesOpen, settings.difficulty)
  useGameSounds(state, settings.soundEnabled)

  const myTurn = isPlayersTurn(state, HUMAN_INDEX)
  const playerAreaRef = useRef<HTMLElement>(null)
  useFocusOnTurnStart(myTurn, playerAreaRef)
  const isPlayable = useCallback(
    (card: Card) => myTurn && isCardPlayable(card, state),
    [myTurn, state],
  )

  const playCard = (card: Card) => {
    if (card.color === 'wild') return setWildCardId(card.id)
    dispatch({ type: 'PLAY_CARD', playerIndex: HUMAN_INDEX, cardId: card.id })
  }
  const pickColor = (color: Color) => {
    if (wildCardId)
      dispatch({
        type: 'PLAY_CARD',
        playerIndex: HUMAN_INDEX,
        cardId: wildCardId,
        chosenColor: color,
      })
    setWildCardId(null)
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
    <div className="game">
      <header className="game__header">
        <div className="game__brand">
          <h1 className="game__title">tres</h1>
          <span className="game__difficulty">Bots: {DIFFICULTY_LABELS[settings.difficulty]}</span>
        </div>
        <div className="game__header-actions">
          <AccountButton />
          <SoundToggle
            enabled={settings.soundEnabled}
            onToggle={() => onSettingsChange({ ...settings, soundEnabled: !settings.soundEnabled })}
          />
          <button type="button" className="button button--ghost" onClick={() => setRulesOpen(true)}>
            Wie spielt man?
          </button>
          <button type="button" className="button button--ghost" onClick={exit}>
            Zum Startbildschirm
          </button>
        </div>
      </header>

      <OpponentList state={state} />
      <TableCenter state={state} />

      <p className="game__status" aria-live="polite">
        <span className="game__event">{describeEvent(state)}</span>{' '}
        <strong>{describeTurn(state)}</strong>
      </p>

      <section
        ref={playerAreaRef}
        className={`game__player ${myTurn ? 'game__player--active' : ''}`}
        aria-label="Deine Karten"
      >
        <ActionBar
          state={state}
          onDraw={() => dispatch({ type: 'DRAW_CARD', playerIndex: HUMAN_INDEX })}
          onKeep={() => dispatch({ type: 'KEEP_CARD', playerIndex: HUMAN_INDEX })}
          onTakePenalty={() => dispatch({ type: 'TAKE_PENALTY', playerIndex: HUMAN_INDEX })}
          onCallTres={() => dispatch({ type: 'CALL_TRES', playerIndex: HUMAN_INDEX })}
        />
        <PlayerHand
          hand={state.players[HUMAN_INDEX].hand}
          drawnCardId={state.drawnCardId}
          isPlayable={isPlayable}
          onPlay={playCard}
        />
      </section>

      <ColorPickerDialog
        open={wildCardId !== null}
        onPick={pickColor}
        onCancel={() => setWildCardId(null)}
      />
      <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <Modal open={state.phase === 'round-over'} title={describeWinner(state)}>
        <p>Noch eine Runde mit {botCount === 1 ? 'einem Bot' : `${botCount} Bots`}?</p>
        <div className="modal__actions">
          <button type="button" className="button button--ghost" onClick={exit}>
            Zum Startbildschirm
          </button>
          <button type="button" className="button button--primary" onClick={newRound} autoFocus>
            Neue Runde
          </button>
        </div>
      </Modal>
    </div>
  )
}
