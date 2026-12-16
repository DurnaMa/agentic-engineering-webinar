import { useEffect, useState, type ReactNode } from 'react'
import { useAccount } from '../account/AccountContext'
import { GameTable, type TableAction } from '../components/GameTable'
import { Modal } from '../components/Modal'
import type { GameState } from '../game/types'
import { useCardFlights } from '../hooks/useCardFlights'
import { useQueuedState } from '../hooks/useQueuedState'
import { DEFAULT_PACING } from '../pacing/pacing'
import type { Settings } from '../ui/settings'
import { describeWinner } from '../ui/texts'
import type { SocketFactory } from './client'
import { activeTable } from './config'
import { LobbyView } from './LobbyView'
import type { ClientMessage, SeatAction, TablePhase, TableSnapshot } from './protocol'
import { LEAVE_TEXTS, SERVER_ERROR_TEXTS } from './texts'
import { TurnTimer } from './TurnTimer'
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

/**
 * The running game: server updates are shown one after another as card flights, and the table
 * stays locked until every card has landed (Epic 4b).
 */
function OnlineGame({ table, game, animateInitial, send, ...props }: OnlineGameProps) {
  const [settled, setSettled] = useState<GameState | null>(null)
  const queued = useQueuedState(game, settled)
  const flights = useCardFlights(queued.shown, table.mySeat, DEFAULT_PACING, { animateInitial })
  // Feeds back when the shown state has settled, so the queue can show the next one.
  if (flights.settledState !== settled) setSettled(flights.settledState)
  const shown = queued.shown
  const current =
    shown.currentPlayerIndex === table.mySeat ? 'Du' : shown.players[shown.currentPlayerIndex].name
  return (
    <GameTable
      state={shown}
      viewerIndex={table.mySeat}
      onAction={(action) => send({ type: 'action', action: toSeatAction(action) })}
      settings={props.settings}
      onSettingsChange={props.onSettingsChange}
      brandInfo={`Tisch ${table.code}`}
      exitLabel="Tisch verlassen"
      onExit={props.onExit}
      flights={{ ...flights, busy: flights.busy || queued.pending }}
      statusExtra={
        <>
          {props.statusExtra}
          {table.phase === 'playing' && (
            <TurnTimer
              deadline={table.turnDeadline}
              clockOffsetMs={props.clockOffsetMs}
              who={current}
            />
          )}
        </>
      }
      roundOverDialog={<RoundOverDialog table={table} send={send} onLeave={props.onLeave} />}
    />
  )
}

/** A multiplayer table: connection state, waiting room and the shared game table. */
export function OnlineScreen({
  serverUrl,
  intent,
  settings,
  onSettingsChange,
  onExit,
  createSocket,
}: OnlineScreenProps) {
  const account = useAccount()
  const getToken = account?.service.getAccessToken.bind(account.service) ?? noToken
  const [tokenSource] = useState(() => getToken)
  const mp = useMultiplayer(serverUrl, tokenSource, intent, createSocket)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const { table, leftReason, error } = mp
  // Phase of the first snapshot: joining in the lobby animates the deal, a reload mid-round not.
  const [joinedPhase, setJoinedPhase] = useState<TablePhase | null>(null)
  if (table && joinedPhase === null) setJoinedPhase(table.phase)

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

  const leave = () => {
    setConfirmLeave(false)
    mp.leave()
  }

  if (!table) {
    return (
      <main className="lobby">
        <p className="lobby__waiting" role="status">
          {mp.status === 'reconnecting'
            ? 'Verbindung wird wiederhergestellt …'
            : 'Verbinde mit dem Spielserver …'}
        </p>
        <button type="button" className="button button--ghost" onClick={() => onExit()}>
          Abbrechen
        </button>
      </main>
    )
  }

  const errorText = error ? SERVER_ERROR_TEXTS[error] : null
  const banner = (
    <>
      {mp.status === 'reconnecting' && (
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
        table={table}
        game={table.game}
        animateInitial={joinedPhase === 'lobby'}
        send={mp.send}
        settings={settings}
        onSettingsChange={onSettingsChange}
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
