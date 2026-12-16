interface SoundToggleProps {
  enabled: boolean
  onToggle: () => void
}

export function SoundToggle({ enabled, onToggle }: SoundToggleProps) {
  const label = `Sound ${enabled ? 'an' : 'aus'}`
  return (
    <button
      type="button"
      className="button button--ghost"
      aria-pressed={enabled}
      title={label}
      onClick={onToggle}
    >
      <span className="button__icon" aria-hidden="true">
        {enabled ? '🔊' : '🔇'}
      </span>{' '}
      <span className="button__label">{label}</span>
    </button>
  )
}
