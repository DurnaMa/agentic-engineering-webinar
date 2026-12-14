import { useCallback, useEffect, useRef, useState } from 'react'
import type { Difficulty } from '../game/bot'
import { MultiplayerClient, type ConnectionStatus, type SocketFactory } from './client'
import type { ClientMessage, ServerErrorCode, ServerMessage, TableSnapshot } from './protocol'

export type TableIntent =
  { type: 'create'; difficulty: Difficulty } | { type: 'join'; code: string }

export type LeaveReason = 'left' | 'closed' | 'replaced'

interface MultiplayerState {
  status: ConnectionStatus
  table: TableSnapshot | null
  error: ServerErrorCode | null
  leftReason: LeaveReason | null
  /** Difference between server and browser clock, for the turn timer. */
  clockOffsetMs: number
}

const INITIAL: MultiplayerState = {
  status: 'connecting',
  table: null,
  error: null,
  leftReason: null,
  clockOffsetMs: 0,
}

/** Keeps the previous game object when no game step happened, so sounds are not replayed. */
function mergeSnapshot(previous: TableSnapshot | null, next: TableSnapshot): TableSnapshot {
  if (previous && previous.gameVersion === next.gameVersion && previous.game && next.game)
    return { ...next, game: previous.game }
  return next
}

/** Connects to the game server for one visit to a table (create, join or rejoin). */
export function useMultiplayer(
  url: string,
  getToken: () => Promise<string | null>,
  intent: TableIntent,
  createSocket?: SocketFactory,
) {
  const [state, setState] = useState<MultiplayerState>(INITIAL)
  const clientRef = useRef<MultiplayerClient | null>(null)
  const tableCodeRef = useRef<string | null>(null)
  const intentRef = useRef(intent)

  useEffect(() => {
    const onMessage = (message: ServerMessage) => {
      if (message.type === 'table') {
        tableCodeRef.current = message.table.code
        setState((current) => ({
          ...current,
          table: mergeSnapshot(current.table, message.table),
          error: null,
          clockOffsetMs: message.table.serverTime - Date.now(),
        }))
      } else if (message.type === 'error') {
        setState((current) => ({ ...current, error: message.code }))
      } else if (message.type === 'left-table') {
        tableCodeRef.current = null
        setState((current) => ({ ...current, table: null, leftReason: message.reason }))
      }
    }
    // After every (re)login: rejoin the known table, or carry out the original intent once.
    const onReady = () => {
      const code = tableCodeRef.current
      const first = intentRef.current
      if (code) client.send({ type: 'join-table', code })
      else if (first.type === 'create')
        client.send({ type: 'create-table', difficulty: first.difficulty })
      else client.send({ type: 'join-table', code: first.code })
    }
    const client = new MultiplayerClient({
      url,
      getToken,
      onMessage,
      onReady,
      onStatus: (status) => setState((current) => ({ ...current, status })),
      createSocket,
    })
    clientRef.current = client
    client.start()
    return () => client.stop()
  }, [url, getToken, createSocket])

  const send = useCallback((message: ClientMessage) => clientRef.current?.send(message), [])
  const leave = useCallback(() => {
    tableCodeRef.current = null
    clientRef.current?.send({ type: 'leave-table' })
  }, [])

  return { ...state, send, leave }
}
