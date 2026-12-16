/**
 * Timing of card flights. Kept in TypeScript (not CSS tokens) because the flights are driven
 * from JavaScript and the game server will need the same numbers (see ADR 0011).
 */
export interface Pacing {
  /** Duration of one card flight. 0 turns flights off (e.g. reduced motion, tests). */
  flightMs: number
  /** Gap between the starts of several drawn cards (penalties). */
  drawStaggerMs: number
  /** Gap between dealt cards at the start of a round. */
  dealStaggerMs: number
}

export const DEFAULT_PACING: Pacing = { flightMs: 450, drawStaggerMs: 150, dealStaggerMs: 80 }

export const NO_FLIGHTS: Pacing = { flightMs: 0, drawStaggerMs: 0, dealStaggerMs: 0 }
