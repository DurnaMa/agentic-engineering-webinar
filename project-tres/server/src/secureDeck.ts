import { randomInt } from 'node:crypto'
import { TRES_PENALTY } from '../../src/game/reducer'
import type { GameState } from '../../src/game/types'

/**
 * Card shuffling for multiplayer with a cryptographic RNG. The game's own 32-bit seeded PRNG
 * is fine against bots, but a player knowing their 7 cards could brute-force 2^32 seeds and
 * reveal every hand and future draw. See ADR 0006.
 */
export function secureShuffle<T>(items: readonly T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export function secureSeed(): number {
  return randomInt(2 ** 32)
}

/** Most cards one action can draw: an open penalty, or a "Tres!" penalty plus one card. */
export function cardsNeededForNextAction(game: GameState): number {
  return Math.max(game.pendingPenalty, 1) + TRES_PENALTY
}

/**
 * Refills the draw pile from the discard pile (all but the top card) with a secure shuffle
 * before it can run empty, so the reducer's seeded reshuffle of known open cards never runs.
 * New cards go underneath the remaining pile; the top of the pile is the last element.
 */
export function topUpDrawPile(game: GameState): GameState {
  if (game.drawPile.length >= cardsNeededForNextAction(game)) return game
  if (game.discardPile.length <= 1) return game
  const top = game.discardPile[game.discardPile.length - 1]
  const reshuffled = secureShuffle(game.discardPile.slice(0, -1))
  return { ...game, drawPile: [...reshuffled, ...game.drawPile], discardPile: [top] }
}
