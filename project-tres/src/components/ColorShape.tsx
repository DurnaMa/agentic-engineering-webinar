import type { ReactNode } from 'react'
import type { Color } from '../game/types'

/** One fixed shape per colour (circle, triangle, square, diamond) so colour is never the only cue. */
const SHAPES: Record<Color, ReactNode> = {
  red: <circle cx="12" cy="12" r="10" />,
  yellow: <polygon points="12,2 23,21 1,21" />,
  green: <rect x="3" y="3" width="18" height="18" />,
  blue: <polygon points="12,1 23,12 12,23 1,12" />,
}

export function ColorShape({ color }: { color: Color }) {
  return (
    <svg className="color-shape" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {SHAPES[color]}
    </svg>
  )
}
