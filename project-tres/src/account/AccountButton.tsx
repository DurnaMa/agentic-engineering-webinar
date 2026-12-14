import { useAccount } from './AccountContext'

/** Header/start-screen entry point; hidden when accounts are not configured. */
export function AccountButton() {
  const account = useAccount()
  if (!account) return null
  const { profile, openAccountDialog } = account
  return (
    <button
      type="button"
      className="button button--ghost account-button"
      aria-label={profile ? `Mein Konto: ${profile.displayName}` : undefined}
      onClick={openAccountDialog}
    >
      <span aria-hidden="true">👤</span> {profile ? profile.displayName : 'Anmelden'}
    </button>
  )
}
