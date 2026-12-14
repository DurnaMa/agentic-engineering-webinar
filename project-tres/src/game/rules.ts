import type { Card, GameState } from './types'

const PENALTY_BY_TYPE: Partial<Record<Card['type'], number>> = {
  'draw-two': 2,
  'wild-draw-four': 4,
}

/** Draw penalty a card imposes (0 for cards that are not draw cards). */
export function penaltyOf(card: Card): number {
  return PENALTY_BY_TYPE[card.type] ?? 0
}

export function topCard(state: GameState): Card {
  return state.discardPile[state.discardPile.length - 1]
}

function matchesTop(card: Card, state: GameState): boolean {
  if (card.color === 'wild' || card.color === state.currentColor) return true
  const top = topCard(state)
  if (card.type !== top.type) return false
  return card.type !== 'number' || card.value === top.value
}

/** While a penalty is open only draw cards of equal or higher penalty may be stacked, colour-blind. */
function canStack(card: Card, state: GameState): boolean {
  const penalty = penaltyOf(card)
  return penalty > 0 && penalty >= penaltyOf(topCard(state))
}

/** Whether the card may be played onto the discard pile, ignoring whose turn it is. */
export function isCardPlayable(card: Card, state: GameState): boolean {
  if (state.drawnCardId !== null && card.id !== state.drawnCardId) return false
  if (state.pendingPenalty > 0) return canStack(card, state)
  return matchesTop(card, state)
}

export function hasPlayableCard(hand: readonly Card[], state: GameState): boolean {
  return hand.some((card) => isCardPlayable(card, state))
}

/** Drawing is only allowed without an open penalty, without a pending drawn card and with no fitting card. */
export function canDraw(state: GameState, playerIndex: number): boolean {
  if (!isPlayersTurn(state, playerIndex)) return false
  if (state.pendingPenalty > 0 || state.drawnCardId !== null) return false
  return !hasPlayableCard(state.players[playerIndex].hand, state)
}

export function isPlayersTurn(state: GameState, playerIndex: number): boolean {
  return state.phase === 'playing' && state.currentPlayerIndex === playerIndex
}

/** Index of the player `steps` seats away in the current direction. */
export function seatAfter(state: GameState, steps: number): number {
  const count = state.players.length
  return (((state.currentPlayerIndex + steps * state.direction) % count) + count) % count
}

export const TRES_HAND_SIZE = 1
const TRES_ANNOUNCE_HAND_SIZE = 2

/**
 * "Tres!" can be called without time pressure during the own turn with two cards left,
 * or afterwards in the open window until the next turn begins.
 */
export function canCallTres(state: GameState, playerIndex: number): boolean {
  if (state.phase !== 'playing') return false
  const call = state.tresCall
  if (call?.playerIndex === playerIndex) return !call.called
  const handSize = state.players[playerIndex].hand.length
  const alreadyAnnounced = state.tresAnnounced === playerIndex
  return (
    isPlayersTurn(state, playerIndex) && !alreadyAnnounced && handSize === TRES_ANNOUNCE_HAND_SIZE
  )
}
