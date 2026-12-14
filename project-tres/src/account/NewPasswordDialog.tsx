import { useState, type FormEvent } from 'react'
import { Modal } from '../components/Modal'
import { FormError, FormField } from './FormField'
import type { AccountService } from './types'
import { useAsyncAction } from './useAsyncAction'
import { MIN_PASSWORD_LENGTH, validatePassword } from './validation'

interface NewPasswordDialogProps {
  open: boolean
  service: AccountService
  onClose: () => void
  onNotice: (message: string) => void
}

/** Shown after following a password-reset link from the e-mail. */
export function NewPasswordDialog({ open, service, onClose, onNotice }: NewPasswordDialogProps) {
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const { pending, error, setError, run } = useAsyncAction()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const invalid =
      validatePassword(password) ??
      (password === repeat ? null : 'Die Passwörter stimmen nicht überein.')
    if (invalid) return setError(invalid)
    void run(async () => {
      await service.updatePassword(password)
      setPassword('')
      setRepeat('')
      onNotice('Dein Passwort wurde geändert.')
      onClose()
    })
  }

  return (
    <Modal open={open} title="Neues Passwort festlegen" onClose={onClose}>
      <form className="account-form" onSubmit={submit} noValidate>
        <FormField
          label="Neues Passwort"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint={`Mindestens ${MIN_PASSWORD_LENGTH} Zeichen.`}
          autoFocus
        />
        <FormField
          label="Passwort wiederholen"
          type="password"
          autoComplete="new-password"
          value={repeat}
          onChange={(e) => setRepeat(e.target.value)}
        />
        <FormError message={error} />
        <div className="modal__actions">
          <button type="button" className="button button--ghost" onClick={onClose}>
            Später
          </button>
          <button type="submit" className="button button--primary" disabled={pending}>
            {pending ? 'Bitte warten …' : 'Passwort speichern'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
