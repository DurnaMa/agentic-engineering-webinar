import { useEffect, useState } from 'react'
import { TURN_TIME_MS } from './protocol'

interface TurnTimerProps {
  deadline: number | null
  clockOffsetMs: number
  /** Whose turn it is, e.g. "Du" or a name. */
  who: string
}

const WARNING_SECONDS = 15
/** Name shown for the viewer's own turn. */
export const YOU_LABEL = 'Du'

/** Remaining turn time, ticking once per second (not a live region, to avoid noise). */
export function TurnTimer({ deadline, clockOffsetMs, who }: TurnTimerProps) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (deadline === null) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [deadline])
  if (deadline === null) return null
  // While cards still fly the deadline lies a bit further out; the display stays at the full time.
  const remainingMs = Math.min(TURN_TIME_MS, deadline - (now + clockOffsetMs))
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000))
  const warning = seconds <= WARNING_SECONDS
  const percent = Math.min(100, (seconds * 1000 * 100) / TURN_TIME_MS)
  return (
    <div className={`turn-timer ${warning ? 'turn-timer--warning' : ''}`}>
      <span className="turn-timer__bar" style={{ width: `${percent}%` }} aria-hidden="true" />
      <span className="turn-timer__text">
        {who === YOU_LABEL ? 'Deine Zugzeit' : `Zugzeit ${who}`}: {seconds} s
      </span>
    </div>
  )
}
