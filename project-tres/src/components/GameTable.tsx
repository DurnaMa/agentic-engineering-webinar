import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { AccountButton } from '../account/AccountButton'
import { isCardPlayable, isPlayersTurn } from '../game/rules'
import type { Card, Color, GameAction, GameState } from '../game/types'
import type { CardFlights } from '../hooks/useCardFlights'
import { useGameSounds } from '../hooks/useGameSounds'
import type { Settings } from '../ui/settings'
import { describeEvent, describeTurn } from '../ui/texts'
import { ActionBar } from './ActionBar'
import { OpponentList, PlayerHand, TableCenter } from './Board'
import { ColorPickerDialog } from './ColorPickerDialog'
import { FlightLayer } from './FlightLayer'
import { RulesDialog } from './RulesDialog'
import { SoundToggle } from './SoundToggle'

/** Actions a player can take at the table; the seat is added by the table itself. */
export type TableAction = Exclude<GameAction, { type: 'NEW_ROUND' }>

/**
 * Keyboard support: the played card's button disappears and focus would fall back to <body>.
 * When the player's turn starts and nothing is focused, focus the first enabled action.
 */
function useFocusOnTurnStart(myTurn: boolean, areaRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!myTurn || document.activeElement !== document.body) return
    areaRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
  }, [myTurn, areaRef])
}

interface GameTableProps {
  state: GameState
  /** Seat of the person using this screen. */
  viewerIndex: number
  onAction: (action: TableAction) => void
  settings: Settings
  onSettingsChange: (settings: Settings) => void
  /** Short info next to the title, e.g. bot level or table code. */
  brandInfo: ReactNode
  exitLabel: string
  onExit: () => void
  /** Extra line under the status, e.g. the turn timer. */
  statusExtra?: ReactNode
  onRulesOpenChange?: (open: boolean) => void
  /** Round-over dialog, owned by the container (local or online); shown once all cards landed. */
  roundOverDialog: ReactNode
  /** Card flights of this table; without them the table changes instantly. */
  flights?: CardFlights
}

/** The game table UI, shared by the local game against bots and the online table. */
export function GameTable({
  state,
  viewerIndex,
  onAction,
  settings,
  onSettingsChange,
  brandInfo,
  exitLabel,
  onExit,
  statusExtra,
  onRulesOpenChange,
  roundOverDialog,
  flights,
}: GameTableProps) {
  const [rulesOpen, setRulesOpen] = useState(false)
  const [wildCardId, setWildCardId] = useState<string | null>(null)
  useGameSounds(state, settings.soundEnabled, viewerIndex)

  const locked = flights?.busy ?? false
  // While cards are flying, nothing can be clicked; the turn starts once everything has landed.
  const myTurn = isPlayersTurn(state, viewerIndex) && !locked
  const playerAreaRef = useRef<HTMLElement>(null)
  useFocusOnTurnStart(myTurn, playerAreaRef)
  const isPlayable = useCallback(
    (card: Card) => myTurn && isCardPlayable(card, state),
    [myTurn, state],
  )

  const toggleRules = (open: boolean) => {
    setRulesOpen(open)
    onRulesOpenChange?.(open)
  }
  const playCard = (card: Card) => {
    if (card.color === 'wild') return setWildCardId(card.id)
    onAction({ type: 'PLAY_CARD', playerIndex: viewerIndex, cardId: card.id })
  }
  const pickColor = (color: Color) => {
    if (wildCardId)
      onAction({
        type: 'PLAY_CARD',
        playerIndex: viewerIndex,
        cardId: wildCardId,
        chosenColor: color,
      })
    setWildCardId(null)
  }

  return (
    <div className="game" ref={flights?.rootRef}>
      <header className="game__header">
        <div className="game__brand">
          <h1 className="game__title">tres</h1>
          <span className="game__difficulty">{brandInfo}</span>
        </div>
        <div className="game__header-actions">
          <AccountButton />
          <SoundToggle
            enabled={settings.soundEnabled}
            onToggle={() => onSettingsChange({ ...settings, soundEnabled: !settings.soundEnabled })}
          />
          <button type="button" className="button button--ghost" onClick={() => toggleRules(true)}>
            Wie spielt man?
          </button>
          <button type="button" className="button button--ghost" onClick={onExit}>
            {exitLabel}
          </button>
        </div>
      </header>

      <OpponentList
        state={state}
        viewerIndex={viewerIndex}
        incomingCount={flights?.incomingCount}
      />
      <TableCenter state={state} isInFlight={flights?.isInFlight} />

      <p className="game__status" aria-live="polite">
        <span className="game__event">{describeEvent(state, viewerIndex)}</span>{' '}
        <strong>{describeTurn(state, viewerIndex)}</strong>
      </p>
      {statusExtra}

      <section
        ref={playerAreaRef}
        className={`game__player ${myTurn ? 'game__player--active' : ''}`}
        aria-label="Deine Karten"
      >
        <fieldset className="game__controls" disabled={locked}>
          <legend className="visually-hidden">Deine Aktionen</legend>
          <ActionBar
            state={state}
            viewerIndex={viewerIndex}
            onDraw={() => onAction({ type: 'DRAW_CARD', playerIndex: viewerIndex })}
            onKeep={() => onAction({ type: 'KEEP_CARD', playerIndex: viewerIndex })}
            onTakePenalty={() => onAction({ type: 'TAKE_PENALTY', playerIndex: viewerIndex })}
            onCallTres={() => onAction({ type: 'CALL_TRES', playerIndex: viewerIndex })}
          />
          <PlayerHand
            hand={state.players[viewerIndex].hand}
            drawnCardId={state.drawnCardId}
            isPlayable={isPlayable}
            onPlay={playCard}
            isInFlight={flights?.isInFlight}
          />
        </fieldset>
      </section>

      <ColorPickerDialog
        open={wildCardId !== null}
        onPick={pickColor}
        onCancel={() => setWildCardId(null)}
      />
      <RulesDialog open={rulesOpen} onClose={() => toggleRules(false)} />
      {!locked && roundOverDialog}
      {flights && <FlightLayer flights={flights.flights} onLanded={flights.onLanded} />}
    </div>
  )
}
