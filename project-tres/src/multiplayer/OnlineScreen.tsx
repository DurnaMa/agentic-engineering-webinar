import { useEffect, useState, type ReactNode } from 'react'
import { useAccount } from '../account/AccountContext'
import { GameTable, type TableAction } from '../components/GameTable'
import { Modal } from '../components/Modal'
import type { GameState } from '../game/types'
import { useCardFlights, type CardFlights } from '../hooks/useCardFlights'
import { useQueuedState } from '../hooks/useQueuedState'
import { DEFAULT_PACING } from '../pacing/pacing'
import type { Settings } from '../ui/settings'
import { describeWinner } from '../ui/texts'
import type { SocketFactory } from './client'
import { activeTable } from './config'
import { LobbyView } from './LobbyView'
import type { ClientMessage, SeatAction, TableSnapshot } from './protocol'
import { LEAVE_TEXTS, SERVER_ERROR_TEXTS } from './texts'
import { TurnTimer, YOU_LABEL } from './TurnTimer'
import { useMultiplayer, type TableIntent } from './useMultiplayer'
import './multiplayer.scss'

interface OnlineScreenProps {
  serverUrl: string
  intent: TableIntent
  settings: Settings
  onSettingsChange: (settings: Settings) => void
  onExit: (message?: string) => void
  createSocket?: SocketFactory
}

const noToken = async () => null

/** Symbol of the leave button, shown alone on phones. */
const LEAVE_TABLE_ICON = '🚪'

/** Strips the seat: the server always uses the sender's own seat. */
function toSeatAction({ playerIndex: _seat, ...action }: TableAction): SeatAction {
  return action as SeatAction
}

function DisconnectedPlayers({ table }: { table: TableSnapshot }) {
  const away = table.seats.filter((seat) => !seat.isBot && !seat.connected)
  if (away.length === 0) return null
  return (
    <p className="online-hint" role="status">
      {away.map((seat) => seat.name).join(', ')} {away.length === 1 ? 'hat' : 'haben'} die
      Verbindung verloren – bis zu 60 s Zeit zum Zurückkommen, danach übernimmt ein Bot.
    </p>
  )
}

function RoundOverDialog({
  table,
  send,
  onLeave,
}: {
  table: TableSnapshot
  send: (message: ClientMessage) => void
  onLeave: () => void
}) {
  const game = table.game
  if (!game) return null
  const host = table.seats.find((seat) => seat.isHost)
  return (
    <Modal open={table.phase === 'round-over'} title={describeWinner(game, table.mySeat)}>
      <p>
        {table.isHost
          ? 'Noch eine Runde am selben Tisch?'
          : `Warte, bis ${host?.name ?? 'der Host'} die nächste Runde startet …`}
      </p>
      <div className="modal__actions">
        <button type="button" className="button button--ghost" onClick={onLeave}>
          Tisch verlassen
        </button>
        {table.isHost && (
          <button
            type="button"
            className="button button--primary"
            onClick={() => send({ type: 'start-round' })}
            autoFocus
          >
            Neue Runde
          </button>
        )}
      </div>
    </Modal>
  )
}

function LeaveConfirm({
  open,
  onStay,
  onLeave,
}: {
  open: boolean
  onStay: () => void
  onLeave: () => void
}) {
  return (
    <Modal open={open} title="Tisch verlassen?" onClose={onStay}>
      <p>Die laufende Runde zählt dann als Niederlage, ein Bot spielt deinen Platz zu Ende.</p>
      <div className="modal__actions">
        <button type="button" className="button button--ghost" onClick={onStay} autoFocus>
          Weiterspielen
        </button>
        <button type="button" className="button button--danger" onClick={onLeave}>
          Verlassen
        </button>
      </div>
    </Modal>
  )
}

function describeCurrentPlayer(game: GameState, mySeat: number): string {
  return game.currentPlayerIndex === mySeat ? YOU_LABEL : game.players[game.currentPlayerIndex].name
}

/**
 * Shows server updates one after another as card flights: the next state waits until every card
 * of the shown one has landed, and the table stays locked meanwhile (Epic 4b, ADR 0013).
 */
function useQueuedFlights(game: GameState, mySeat: number, animateInitial: boolean) {
  const [settledState, setSettledState] = useState<GameState | null>(null)
  const queuedGame = useQueuedState(game, settledState)
  const flights = useCardFlights(queuedGame.shown, mySeat, DEFAULT_PACING, { animateInitial })
  // Feeds back when the shown state has settled, so the queue can show the next one.
  if (flights.settledState !== settledState) setSettledState(flights.settledState)
  const lockedFlights: CardFlights = { ...flights, busy: flights.busy || queuedGame.pending }
  return { shown: queuedGame.shown, flights: lockedFlights }
}

interface OnlineGameStatusProps {
  table: TableSnapshot
  shown: GameState
  clockOffsetMs: number
  children: ReactNode
}

function OnlineGameStatus({ table, shown, clockOffsetMs, children }: OnlineGameStatusProps) {
  return (
    <>
      {children}
      {table.phase === 'playing' && (
        <TurnTimer
          deadline={table.turnDeadline}
          clockOffsetMs={clockOffsetMs}
          who={describeCurrentPlayer(shown, table.mySeat)}
        />
      )}
    </>
  )
}

interface OnlineGameProps {
  table: TableSnapshot
  game: GameState
  animateInitial: boolean
  send: (message: ClientMessage) => void
  settings: Settings
  onSettingsChange: (settings: Settings) => void
  onExit: () => void
  onLeave: () => void
  statusExtra: ReactNode
  clockOffsetMs: number
}

function OnlineGame({
  table,
  game,
  animateInitial,
  send,
  onLeave,
  ...tableProps
}: OnlineGameProps) {
  const { settings, onSettingsChange, onExit, statusExtra, clockOffsetMs } = tableProps
  const { shown, flights } = useQueuedFlights(game, table.mySeat, animateInitial)
  return (
    <GameTable
      state={shown}
      viewerIndex={table.mySeat}
      onAction={(action) => send({ type: 'action', action: toSeatAction(action) })}
      {...{ settings, onSettingsChange, onExit, flights }}
      brandInfo={`Tisch ${table.code}`}
      exitLabel="Tisch verlassen"
      exitIcon={LEAVE_TABLE_ICON}
      statusExtra={
        <OnlineGameStatus table={table} shown={shown} clockOffsetMs={clockOffsetMs}>
          {statusExtra}
        </OnlineGameStatus>
      }
      roundOverDialog={<RoundOverDialog table={table} send={send} onLeave={onLeave} />}
    />
  )
}

function ConnectingView({
  reconnecting,
  onCancel,
}: {
  reconnecting: boolean
  onCancel: () => void
}) {
  return (
    <main className="lobby">
      <p className="lobby__waiting" role="status">
        {reconnecting ? 'Verbindung wird wiederhergestellt …' : 'Verbinde mit dem Spielserver …'}
      </p>
      <button type="button" className="button button--ghost" onClick={onCancel}>
        Abbrechen
      </button>
    </main>
  )
}

function ConnectionBanner({
  reconnecting,
  errorText,
}: {
  reconnecting: boolean
  errorText: string | null
}) {
  return (
    <>
      {reconnecting && (
        <p className="online-hint online-hint--warn" role="status">
          Verbindung unterbrochen – wird wiederhergestellt …
        </p>
      )}
      {errorText && (
        <p className="online-hint online-hint--warn" role="alert">
          {errorText}
        </p>
      )}
    </>
  )
}

/** Remembers the table and leaves the screen when the seat ended or could not be taken. */
function useTableExit(mp: ReturnType<typeof useMultiplayer>, onExit: OnlineScreenProps['onExit']) {
  const { table, leftReason, error } = mp
  useEffect(() => {
    if (table) activeTable.set(table.code)
  }, [table])
  useEffect(() => {
    if (!leftReason) return
    activeTable.clear()
    onExit(leftReason === 'left' ? undefined : LEAVE_TEXTS[leftReason])
  }, [leftReason, onExit])
  // Could not get a seat at all (wrong code, full, already started): back to the start screen.
  useEffect(() => {
    if (error && !table && error !== 'rate-limited') {
      activeTable.clear()
      onExit(SERVER_ERROR_TEXTS[error])
    }
  }, [error, table, onExit])
}

/**
 * Whether this visit has seen the waiting room. Only then is the deal animated; after a reload in
 * the middle of a round the current state shows right away.
 */
function useSawLobby(table: TableSnapshot | null): boolean {
  const [sawLobby, setSawLobby] = useState(false)
  if (table?.phase === 'lobby' && !sawLobby) setSawLobby(true)
  return sawLobby
}

/** A multiplayer table: connection state, waiting room and the shared game table. */
export function OnlineScreen({
  serverUrl,
  intent,
  onExit,
  createSocket,
  ...rest
}: OnlineScreenProps) {
  const account = useAccount()
  const getToken = account?.service.getAccessToken.bind(account.service) ?? noToken
  const [tokenSource] = useState(() => getToken)
  const mp = useMultiplayer(serverUrl, tokenSource, intent, createSocket)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const sawLobby = useSawLobby(mp.table)
  useTableExit(mp, onExit)
  const leave = () => {
    setConfirmLeave(false)
    mp.leave()
  }
  const { table } = mp
  const reconnecting = mp.status === 'reconnecting'
  if (!table) return <ConnectingView reconnecting={reconnecting} onCancel={() => onExit()} />
  const banner = (
    <ConnectionBanner
      reconnecting={reconnecting}
      errorText={mp.error ? SERVER_ERROR_TEXTS[mp.error] : null}
    />
  )
  if (table.phase === 'lobby' || !table.game) {
    return (
      <>
        {banner}
        <LobbyView table={table} send={mp.send} onLeave={leave} />
      </>
    )
  }
  return (
    <>
      <OnlineGame
        {...rest}
        table={table}
        game={table.game}
        animateInitial={sawLobby}
        send={mp.send}
        onExit={() => (table.phase === 'playing' ? setConfirmLeave(true) : leave())}
        onLeave={leave}
        statusExtra={
          <>
            {banner}
            <DisconnectedPlayers table={table} />
          </>
        }
        clockOffsetMs={mp.clockOffsetMs}
      />
      <LeaveConfirm open={confirmLeave} onStay={() => setConfirmLeave(false)} onLeave={leave} />
    </>
  )
}
