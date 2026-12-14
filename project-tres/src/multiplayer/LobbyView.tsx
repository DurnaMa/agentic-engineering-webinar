import { useState } from 'react'
import { DIFFICULTY_LABELS } from '../ui/settings'
import { MAX_SEATS, MIN_SEATS, type ClientMessage, type TableSnapshot } from './protocol'
import { inviteLink } from './config'

interface LobbyViewProps {
  table: TableSnapshot
  send: (message: ClientMessage) => void
  onLeave: () => void
}

function InviteBox({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  const link = inviteLink(code)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="invite">
      <p className="invite__label">Tisch-Code</p>
      <p className="invite__code" aria-label={`Tisch-Code ${[...code].join(' ')}`}>
        {code}
      </p>
      <div className="invite__link">
        <input className="form-field__input" name="invite-link" readOnly value={link} aria-label="Einladungslink" />
        <button type="button" className="button button--ghost" onClick={copy}>
          {copied ? 'Kopiert ✓' : 'Link kopieren'}
        </button>
      </div>
    </div>
  )
}

/** Waiting room before a round: invite, seats, bots and start (host only). */
export function LobbyView({ table, send, onLeave }: LobbyViewProps) {
  const host = table.seats.find((seat) => seat.isHost)
  const full = table.seats.length >= MAX_SEATS
  return (
    <main className="lobby">
      <h1 className="lobby__title">Dein Tisch</h1>
      <InviteBox code={table.code} />
      <section aria-labelledby="seats-title">
        <h2 id="seats-title" className="lobby__subtitle">
          Plätze ({table.seats.length}/{MAX_SEATS})
        </h2>
        <ul className="seats">
          {table.seats.map((seat, index) => (
            <li key={index} className="seat">
              <span className="seat__name">
                {seat.isBot ? '🤖' : '👤'} {seat.name}
                {index === table.mySeat && ' (du)'}
              </span>
              <span className="seat__info">
                {seat.isHost && <span className="badge">Host</span>}
                {seat.isBot && (
                  <span className="badge">Bot · {DIFFICULTY_LABELS[table.difficulty]}</span>
                )}
                {!seat.connected && <span className="badge badge--warn">Verbindung weg</span>}
                {table.isHost && seat.isBot && (
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => send({ type: 'remove-bot', seatIndex: index })}
                    aria-label={`${seat.name} entfernen`}
                  >
                    Entfernen
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <div className="lobby__actions">
        {table.isHost ? (
          <>
            <button
              type="button"
              className="button button--ghost"
              onClick={() => send({ type: 'add-bot' })}
              disabled={full}
            >
              Bot hinzufügen
            </button>
            <button
              type="button"
              className="button button--primary button--large"
              onClick={() => send({ type: 'start-round' })}
              disabled={table.seats.length < MIN_SEATS}
            >
              Runde starten
            </button>
          </>
        ) : (
          <p className="lobby__waiting">
            Warte, bis {host?.name ?? 'der Host'} die Runde startet …
          </p>
        )}
        <button type="button" className="button button--ghost" onClick={onLeave}>
          Tisch verlassen
        </button>
      </div>
    </main>
  )
}
