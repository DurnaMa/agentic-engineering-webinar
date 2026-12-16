import { phoneIconClasses } from '../ui/phoneIconButton'
import { useAccount } from './AccountContext'

/** Header/start-screen entry point; hidden when accounts are not configured. */
export function AccountButton({ iconOnlyOnPhones = false }: { iconOnlyOnPhones?: boolean }) {
  const account = useAccount()
  if (!account) return null
  const { profile, openAccountDialog } = account
  const label = profile ? profile.displayName : 'Anmelden'
  const classes = phoneIconClasses(iconOnlyOnPhones)
  return (
    <button
      type="button"
      className={`button button--ghost account-button ${classes.button}`}
      aria-label={profile ? `Mein Konto: ${profile.displayName}` : undefined}
      title={profile ? 'Mein Konto' : label}
      onClick={openAccountDialog}
    >
      <span className="button__icon" aria-hidden="true">
        👤
      </span>{' '}
      <span className={classes.label}>{label}</span>
    </button>
  )
}
