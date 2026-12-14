import { randomInt } from 'node:crypto'
import type { RandomSource } from '../../src/game/bot'
import {
  TABLE_CODE_ALPHABET,
  TABLE_CODE_LENGTH,
  type ClientMessage,
  type ServerMessage,
} from '../../src/multiplayer/protocol'
import { Table, type Scheduler, type TableUser } from './table'

export interface LobbyDeps {
  scheduler: Scheduler
  random: RandomSource
  /** Sends a message to every open connection of this user. */
  send(userId: string, message: ServerMessage): void
  recordResult(userId: string, won: boolean): void
  createCode?: () => string
}

export function randomTableCode(): string {
  return Array.from(
    { length: TABLE_CODE_LENGTH },
    () => TABLE_CODE_ALPHABET[randomInt(TABLE_CODE_ALPHABET.length)],
  ).join('')
}

/**
 * All tables of this server process (in memory only, see ADR 0005).
 * A user sits at no more than one table at a time.
 */
export class Lobby {
  private readonly tables = new Map<string, Table>()
  private readonly tableOfUser = new Map<string, Table>()
  private readonly deps: LobbyDeps

  constructor(deps: LobbyDeps) {
    this.deps = deps
  }

  get tableCount(): number {
    return this.tables.size
  }

  /** A (re)connected user gets the table they are still seated at, if any. */
  connected(user: TableUser): void {
    const table = this.tableOfUser.get(user.userId)
    if (table) table.join(user)
  }

  disconnected(userId: string): void {
    this.tableOfUser.get(userId)?.disconnect(userId)
  }

  handle(user: TableUser, message: Exclude<ClientMessage, { type: 'auth' }>): void {
    const error = this.dispatch(user, message)
    if (error) this.deps.send(user.userId, { type: 'error', code: error })
  }

  /** Server shutdown: end all tables without results. */
  closeAll(): void {
    for (const table of [...this.tables.values()]) table.close()
  }

  private dispatch(user: TableUser, message: Exclude<ClientMessage, { type: 'auth' }>) {
    const table = this.tableOfUser.get(user.userId)
    switch (message.type) {
      case 'create-table':
        table?.leave(user.userId)
        this.createTable(user, message.difficulty)
        return null
      case 'join-table':
        return this.joinTable(user, message.code)
      case 'leave-table':
        table?.leave(user.userId)
        return null
      case 'add-bot':
        return table ? table.addBot(user.userId) : 'table-not-found'
      case 'remove-bot':
        return table ? table.removeBot(user.userId, message.seatIndex) : 'table-not-found'
      case 'start-round':
        return table ? table.startRound(user.userId) : 'table-not-found'
      case 'action':
        return table ? table.act(user.userId, message.action) : 'table-not-found'
    }
  }

  private joinTable(user: TableUser, code: string) {
    const target = this.tables.get(code)
    if (!target) return 'table-not-found'
    // Check first: a failed join must not cost the user their current seat.
    const refused = target.canAccept(user.userId)
    if (refused) return refused
    const current = this.tableOfUser.get(user.userId)
    if (current && current !== target) current.leave(user.userId)
    const error = target.join(user)
    if (!error) this.tableOfUser.set(user.userId, target)
    return error
  }

  private createTable(user: TableUser, difficulty: Table['difficulty']): void {
    let code = this.newCode()
    while (this.tables.has(code)) code = this.newCode()
    const table = new Table(code, user, difficulty, {
      scheduler: this.deps.scheduler,
      random: this.deps.random,
      listener: {
        onUpdate: (changed) => this.broadcast(changed),
        onUserRemoved: (userId, reason) => {
          if (this.tableOfUser.get(userId) === table) this.tableOfUser.delete(userId)
          this.deps.send(userId, { type: 'left-table', reason })
        },
        onResult: (userId, won) => this.deps.recordResult(userId, won),
        onClosed: (closed) => this.tables.delete(closed.code),
      },
    })
    this.tables.set(code, table)
    this.tableOfUser.set(user.userId, table)
    this.broadcast(table)
  }

  private newCode(): string {
    return (this.deps.createCode ?? randomTableCode)()
  }

  private broadcast(table: Table): void {
    for (const userId of table.userIds()) {
      const snapshot = table.snapshotFor(userId)
      if (snapshot) this.deps.send(userId, { type: 'table', table: snapshot })
    }
  }
}
