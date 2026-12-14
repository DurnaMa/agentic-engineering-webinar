import { useState, type FormEvent } from 'react'
import { FormError, FormField } from '../account/FormField'
import { Modal } from '../components/Modal'
import type { Difficulty } from '../game/bot'
import { DIFFICULTY_LABELS } from '../ui/settings'
import { isValidTableCode, normalizeTableCode, TABLE_CODE_LENGTH } from './protocol'
import type { TableIntent } from './useMultiplayer'

interface MultiplayerDialogProps {
  open: boolean
  difficulty: Difficulty
  onClose: () => void
  onChoose: (intent: TableIntent) => void
}

/** Start a private table or join one with a code. */
export function MultiplayerDialog({ open, difficulty, onClose, onChoose }: MultiplayerDialogProps) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)

  const join = (event: FormEvent) => {
    event.preventDefault()
    const normalized = normalizeTableCode(code)
    if (!isValidTableCode(normalized))
      return setError(`Der Code hat ${TABLE_CODE_LENGTH} Zeichen, z. B. K7M2QX.`)
    onChoose({ type: 'join', code: normalized })
  }

  return (
    <Modal open={open} title="Mit Freunden spielen" onClose={onClose}>
      <div className="multiplayer-choice">
        <section className="multiplayer-choice__option">
          <h3>Tisch eröffnen</h3>
          <p>
            Du bekommst einen Code und einen Link zum Teilen. Freie Plätze kannst du mit Bots (Stufe{' '}
            {DIFFICULTY_LABELS[difficulty]}) auffüllen.
          </p>
          <button
            type="button"
            className="button button--primary"
            onClick={() => onChoose({ type: 'create', difficulty })}
            autoFocus
          >
            Tisch eröffnen
          </button>
        </section>
        <form className="multiplayer-choice__option account-form" onSubmit={join} noValidate>
          <h3>Code eingeben</h3>
          <FormField
            label="Tisch-Code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={TABLE_CODE_LENGTH + 2}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
          <FormError message={error} />
          <button type="submit" className="button button--ghost">
            Beitreten
          </button>
        </form>
      </div>
      <div className="modal__actions">
        <button type="button" className="button button--ghost" onClick={onClose}>
          Abbrechen
        </button>
      </div>
    </Modal>
  )
}
