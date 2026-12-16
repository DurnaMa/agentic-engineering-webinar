import { phoneIconClasses } from '../ui/phoneIconButton'

interface SoundToggleProps {
  enabled: boolean
  onToggle: () => void
  /** In the game header the button shrinks to its symbol on phones. */
  iconOnlyOnPhones?: boolean
}

export function SoundToggle({ enabled, onToggle, iconOnlyOnPhones = false }: SoundToggleProps) {
  const label = `Sound ${enabled ? 'an' : 'aus'}`
  const classes = phoneIconClasses(iconOnlyOnPhones)
  return (
    <button
      type="button"
      className={`button button--ghost ${classes.button}`}
      aria-pressed={enabled}
      title={label}
      onClick={onToggle}
    >
      <span className="button__icon" aria-hidden="true">
        {enabled ? '🔊' : '🔇'}
      </span>{' '}
      <span className={classes.label}>{label}</span>
    </button>
  )
}
