import { useState, type FormEvent } from 'react'
import { Modal } from '../components/Modal'
import { FormError, FormField } from './FormField'
import type { AccountService } from './types'
import { useAsyncAction } from './useAsyncAction'
import {
  MIN_PASSWORD_LENGTH,
  validateDisplayName,
  validateEmail,
  validatePassword,
} from './validation'

type Mode = 'sign-in' | 'sign-up' | 'reset'

const TITLES: Record<Mode, string> = {
  'sign-in': 'Anmelden',
  'sign-up': 'Registrieren',
  reset: 'Passwort vergessen',
}

interface AuthDialogProps {
  open: boolean
  service: AccountService
  onClose: () => void
}

export function AuthDialog({ open, service, onClose }: AuthDialogProps) {
  const [mode, setMode] = useState<Mode>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [success, setSuccess] = useState<string | null>(null)
  const { pending, error, setError, run } = useAsyncAction()

  const switchMode = (next: Mode) => {
    setMode(next)
    setError(null)
    setSuccess(null)
  }
  const close = () => {
    switchMode('sign-in')
    setPassword('')
    onClose()
  }

  const validate = (): string | null =>
    validateEmail(email) ??
    (mode === 'reset' ? null : validatePassword(password)) ??
    (mode === 'sign-up' ? validateDisplayName(displayName) : null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const invalid = validate()
    if (invalid) return setError(invalid)
    void run(async () => {
      if (mode === 'sign-in') {
        await service.signIn(email.trim(), password)
        close()
      } else if (mode === 'sign-up') {
        const outcome = await service.signUp({ email: email.trim(), password, displayName })
        if (outcome === 'signed-in') close()
        else
          setSuccess(
            'Fast geschafft! Bitte bestätige deine E-Mail-Adresse über den Link, den wir dir geschickt haben. Danach kannst du dich anmelden.',
          )
      } else {
        await service.requestPasswordReset(email.trim())
        setSuccess(
          'Falls es einen Account mit dieser E-Mail gibt, haben wir dir einen Link geschickt.',
        )
      }
    })
  }

  return (
    <Modal open={open} title={TITLES[mode]} onClose={close}>
      {success ? (
        <>
          <p className="form-success" role="status">
            {success}
          </p>
          <div className="modal__actions">
            <button type="button" className="button button--primary" onClick={close} autoFocus>
              OK
            </button>
          </div>
        </>
      ) : (
        <form className="account-form" onSubmit={submit} noValidate>
          {mode === 'sign-in' && (
            <p className="account-form__intro">
              Melde dich an, damit deine Runden in die Statistik zählen.
            </p>
          )}
          <FormField
            label="E-Mail"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />
          {mode === 'sign-up' && (
            <FormField
              label="Anzeigename"
              autoComplete="username"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              hint="3–20 Zeichen: Buchstaben, Ziffern oder _. Später nicht änderbar."
              required
            />
          )}
          {mode !== 'reset' && (
            <FormField
              label="Passwort"
              type="password"
              autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              hint={mode === 'sign-up' ? `Mindestens ${MIN_PASSWORD_LENGTH} Zeichen.` : undefined}
              required
            />
          )}
          {mode === 'sign-up' && (
            <p className="account-form__privacy">
              Datenschutz: Wir speichern nur deine E-Mail-Adresse, deinen Anzeigenamen und deine
              Spielzähler – ausschließlich für Login und Statistik, auf Servern in der EU
              (Frankfurt). Du kannst deinen Account samt aller Daten jederzeit unter „Mein Konto“
              löschen.
            </p>
          )}
          <FormError message={error} />
          <div className="modal__actions">
            <button type="button" className="button button--ghost" onClick={close}>
              Abbrechen
            </button>
            <button type="submit" className="button button--primary" disabled={pending}>
              {pending ? 'Bitte warten …' : SUBMIT_LABELS[mode]}
            </button>
          </div>
          <div className="account-form__links">
            {mode === 'sign-in' && (
              <>
                <button type="button" className="link-button" onClick={() => switchMode('sign-up')}>
                  Noch kein Account? Registrieren
                </button>
                <button type="button" className="link-button" onClick={() => switchMode('reset')}>
                  Passwort vergessen?
                </button>
              </>
            )}
            {mode !== 'sign-in' && (
              <button type="button" className="link-button" onClick={() => switchMode('sign-in')}>
                Zurück zur Anmeldung
              </button>
            )}
          </div>
        </form>
      )}
    </Modal>
  )
}

const SUBMIT_LABELS: Record<Mode, string> = {
  'sign-in': 'Anmelden',
  'sign-up': 'Account erstellen',
  reset: 'Link senden',
}
