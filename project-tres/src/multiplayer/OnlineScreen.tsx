import { useEffect, useState } from 'react'
import { useAccount } from '../account/AccountContext'
import { GameTable, type TableAction } from '../components/GameTable'
import { Modal } from '../components/Modal'
import type { Settings } from '../ui/settings'
import { describeWinner } from '../ui/texts'
import type { SocketFactory } from './client'
import { activeTable } from './config'
import { LobbyView } from './LobbyView'
import type { ClientMessage, SeatAction, TableSnapshot } from './protocol'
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

  const game = table.game
  const current =
    game.currentPlayerIndex === table.mySeat ? 'Du' : game.players[game.currentPlayerIndex].name
  return (
    <>
      <GameTable
        state={game}
        viewerIndex={table.mySeat}
        onAction={(action) => mp.send({ type: 'action', action: toSeatAction(action) })}
        settings={settings}
        onSettingsChange={onSettingsChange}
        brandInfo={`Tisch ${table.code}`}
        exitLabel="Tisch verlassen"
        onExit={() => (table.phase === 'playing' ? setConfirmLeave(true) : leave())}
        statusExtra={
          <>
            {banner}
            <DisconnectedPlayers table={table} />
            {table.phase === 'playing' && (
              <TurnTimer
                deadline={table.turnDeadline}
                clockOffsetMs={mp.clockOffsetMs}
                who={current}
              />
            )}
          </>
        }
        roundOverDialog={<RoundOverDialog table={table} send={mp.send} onLeave={leave} />}
      />
      <LeaveConfirm open={confirmLeave} onStay={() => setConfirmLeave(false)} onLeave={leave} />
    </>
  )
}
