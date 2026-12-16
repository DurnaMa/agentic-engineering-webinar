import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { AccountButton } from '../account/AccountButton'
import { canDraw, isCardPlayable, isPlayersTurn } from '../game/rules'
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
import { phoneIconClasses } from '../ui/phoneIconButton'
import { SoundToggle } from './SoundToggle'

const RULES_ICON = '❔'
const HOME_ICON = '🏠'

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
  /** Symbol of the exit button, shown alone on small screens. */
  exitIcon?: string
  onExit: () => void
  /** Extra line under the status, e.g. the turn timer. */
  statusExtra?: ReactNode
  onRulesOpenChange?: (open: boolean) => void
  /** Round-over dialog, owned by the container (local or online); shown once all cards landed. */
  roundOverDialog: ReactNode
  /** Card flights of this table; without them the table changes instantly. */
  flights?: CardFlights
}

interface GameHeaderProps extends Pick<
  GameTableProps,
  'settings' | 'onSettingsChange' | 'brandInfo' | 'exitLabel' | 'exitIcon' | 'onExit'
> {
  onOpenRules: () => void
}

interface HeaderButtonProps {
  icon: string
  label: string
  onClick: () => void
}

const HEADER_BUTTON_CLASSES = phoneIconClasses(true)

/** Header button that turns into its symbol on phones; the symbol is shown only there (Epic 5). */
function HeaderButton({ icon, label, onClick }: HeaderButtonProps) {
  return (
    <button
      type="button"
      className={`button button--ghost ${HEADER_BUTTON_CLASSES.button}`}
      title={label}
      onClick={onClick}
    >
      <span className="button__icon button__icon--phone-only" aria-hidden="true">
        {icon}
      </span>{' '}
      <span className={HEADER_BUTTON_CLASSES.label}>{label}</span>
    </button>
  )
}

function GameHeader({
  settings,
  onSettingsChange,
  brandInfo,
  exitLabel,
  exitIcon = HOME_ICON,
  onExit,
  onOpenRules,
}: GameHeaderProps) {
  const toggleSound = () => onSettingsChange({ ...settings, soundEnabled: !settings.soundEnabled })
  return (
    <header className="game__header">
      <div className="game__brand">
        <h1 className="game__title">tres</h1>
        <span className="game__difficulty">{brandInfo}</span>
      </div>
      <div className="game__header-actions">
        <AccountButton iconOnlyOnPhones />
        <SoundToggle enabled={settings.soundEnabled} onToggle={toggleSound} iconOnlyOnPhones />
        <HeaderButton icon={RULES_ICON} label="Wie spielt man?" onClick={onOpenRules} />
        <HeaderButton icon={exitIcon} label={exitLabel} onClick={onExit} />
      </div>
    </header>
  )
}

/** Wild cards first ask for a colour; every other card is played right away. */
function useWildCardPicker(viewerIndex: number, onAction: (action: TableAction) => void) {
  const [wildCardId, setWildCardId] = useState<string | null>(null)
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
  return { pickerOpen: wildCardId !== null, playCard, pickColor, cancel: () => setWildCardId(null) }
}

interface PlayerAreaProps {
  state: GameState
  viewerIndex: number
  onAction: (action: TableAction) => void
  onPlayCard: (card: Card) => void
  flights?: CardFlights
}

/** The viewer's actions and hand; locked as a whole while cards are still flying. */
function PlayerArea({ state, viewerIndex, onAction, onPlayCard, flights }: PlayerAreaProps) {
  const isInputLocked = flights?.busy ?? false
  const canActNow = isPlayersTurn(state, viewerIndex) && !isInputLocked
  const areaRef = useRef<HTMLElement>(null)
  useFocusOnTurnStart(canActNow, areaRef)
  const isPlayable = useCallback(
    (card: Card) => canActNow && isCardPlayable(card, state),
    [canActNow, state],
  )
  const act = (type: 'DRAW_CARD' | 'KEEP_CARD' | 'TAKE_PENALTY' | 'CALL_TRES') => () =>
    onAction({ type, playerIndex: viewerIndex })
  return (
    <section
      ref={areaRef}
      className={`game__player ${canActNow ? 'game__player--active' : ''}`}
      aria-label="Deine Karten"
    >
      <fieldset className="game__controls" disabled={isInputLocked}>
        <legend className="visually-hidden">Deine Aktionen</legend>
        <ActionBar
          state={state}
          viewerIndex={viewerIndex}
          onDraw={act('DRAW_CARD')}
          onKeep={act('KEEP_CARD')}
          onTakePenalty={act('TAKE_PENALTY')}
          onCallTres={act('CALL_TRES')}
        />
        <PlayerHand
          hand={state.players[viewerIndex].hand}
          drawnCardId={state.drawnCardId}
          isPlayable={isPlayable}
          onPlay={onPlayCard}
          isInFlight={flights?.isInFlight}
        />
      </fieldset>
    </section>
  )
}

/** The game table UI, shared by the local game against bots and the online table. */
export function GameTable(props: GameTableProps) {
  const { state, viewerIndex, onAction, settings, statusExtra, onRulesOpenChange, flights } = props
  const [rulesOpen, setRulesOpen] = useState(false)
  const picker = useWildCardPicker(viewerIndex, onAction)
  useGameSounds(state, settings.soundEnabled, viewerIndex)
  const toggleRules = (open: boolean) => {
    setRulesOpen(open)
    onRulesOpenChange?.(open)
  }
  return (
    <div className="game" ref={flights?.rootRef}>
      <GameHeader {...props} onOpenRules={() => toggleRules(true)} />
      <OpponentList
        state={state}
        viewerIndex={viewerIndex}
        countIncoming={flights?.countIncoming}
      />
      <TableCenter
        state={state}
        isInFlight={flights?.isInFlight}
        drawHighlighted={!flights?.busy && canDraw(state, viewerIndex)}
      />
      <div className="game__info">
        <p className="game__status" aria-live="polite">
          <span className="game__event">{describeEvent(state, viewerIndex)}</span>{' '}
          <strong>{describeTurn(state, viewerIndex)}</strong>
        </p>
        {statusExtra}
      </div>
      <PlayerArea {...props} onPlayCard={picker.playCard} />
      <ColorPickerDialog
        open={picker.pickerOpen}
        onPick={picker.pickColor}
        onCancel={picker.cancel}
      />
      <RulesDialog open={rulesOpen} onClose={() => toggleRules(false)} />
      {!flights?.busy && props.roundOverDialog}
      {flights && <FlightLayer flights={flights.flights} onLanded={flights.onLanded} />}
    </div>
  )
}
