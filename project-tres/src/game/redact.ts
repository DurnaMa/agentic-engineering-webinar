import type { Card, GameState } from './types'

const hiddenCard = (owner: string, index: number): Card => ({
  id: `hidden-${owner}-${index}`,
  color: 'wild',
  type: 'wild',
  value: null,
})

const hideCards = (cards: readonly Card[], owner: string) =>
  cards.map((_, index) => hiddenCard(owner, index))

/**
 * What one seat may see: its own hand, the open discard pile and card counts.
 * Other hands and the draw pile become neutral placeholders (card ids would reveal the cards),
 * and the random state stays secret so nobody can predict the next draws.
 */
export function redactForViewer(state: GameState, viewerIndex: number): GameState {
  const ownDrawnCard = state.currentPlayerIndex === viewerIndex
  return {
    ...state,
    players: state.players.map((player, index) =>
      index === viewerIndex ? player : { ...player, hand: hideCards(player.hand, `p${index}`) },
    ),
    drawPile: hideCards(state.drawPile, 'pile'),
    drawnCardId: ownDrawnCard ? state.drawnCardId : null,
    rngState: 0,
  }
}
