import type { BotView, RandomSource } from '../game/bot'

/** Thinking time when the bot has a real choice between fitting cards. */
export const CHOICE_THINK_MS = { min: 2000, max: 4000 } as const
/** Thinking time when the bot has no choice (it must draw, keep or take the penalty). */
export const FORCED_THINK_MS = { min: 1000, max: 2000 } as const
export const MAX_BOT_THINK_MS = CHOICE_THINK_MS.max

/** Share of the choice range that comes from chance; the rest grows with the number of options. */
const RANDOM_SHARE = 0.75
/** From this many fitting cards on, the bot thinks as long as it gets. */
const MANY_OPTIONS = 5

function randomBetween(min: number, max: number, random: RandomSource): number {
  return min + random() * (max - min)
}

/**
 * How long a bot "thinks" before its move, so it feels like a person at the table:
 * quick when there is nothing to decide, a bit longer the more fitting cards it holds.
 */
export function botThinkTimeMs(view: BotView, random: RandomSource = Math.random): number {
  const options = view.hand.filter((card) => view.canPlay(card)).length
  if (options === 0)
    return Math.round(randomBetween(FORCED_THINK_MS.min, FORCED_THINK_MS.max, random))
  const span = CHOICE_THINK_MS.max - CHOICE_THINK_MS.min
  const chance = random() * span * RANDOM_SHARE
  const deliberation =
    (Math.min(options - 1, MANY_OPTIONS - 1) / (MANY_OPTIONS - 1)) * span * (1 - RANDOM_SHARE)
  return Math.round(CHOICE_THINK_MS.min + chance + deliberation)
}
