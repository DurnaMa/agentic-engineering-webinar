import { isCardPlayable, topCard } from './rules'
import { COLORS, type Card, type Color, type GameAction, type GameState } from './types'

/**
 * Everything a bot may know: its own hand plus public table information.
 * Other players' hands are reduced to card counts so bots cannot cheat.
 */
export interface BotView {
  playerIndex: number
  hand: Card[]
  opponentCardCounts: number[]
  topCard: Card
  currentColor: Color
  pendingPenalty: number
  drawnCardId: string | null
  /** Whether a card is playable in the current situation; based on public information only. */
  canPlay: (card: Card) => boolean
}

export function createBotView(state: GameState, playerIndex: number): BotView {
  const publicState: GameState = {
    ...state,
    players: state.players.map((player, index) =>
      index === playerIndex ? player : { ...player, hand: [] },
    ),
    drawPile: [],
  }
  return {
    playerIndex,
    hand: [...state.players[playerIndex].hand],
    opponentCardCounts: state.players
      .filter((_, index) => index !== playerIndex)
      .map((p) => p.hand.length),
    topCard: topCard(state),
    currentColor: state.currentColor,
    pendingPenalty: state.pendingPenalty,
    drawnCardId: state.drawnCardId,
    canPlay: (card) => isCardPlayable(card, publicState),
  }
}

function playAction(view: BotView, card: Card): GameAction {
  const chosenColor = card.color === 'wild' ? COLORS[0] : undefined
  return { type: 'PLAY_CARD', playerIndex: view.playerIndex, cardId: card.id, chosenColor }
}

/**
 * Placeholder bot for Epic 1: plays the first playable card, always takes penalties,
 * picks the first colour for wild cards. Epic 2 replaces it with the real heuristic.
 */
export function choosePlaceholderBotAction(view: BotView): GameAction {
  const { playerIndex } = view
  if (view.pendingPenalty > 0) return { type: 'TAKE_PENALTY', playerIndex }
  const playable = view.hand.find((card) => view.canPlay(card))
  if (playable) return playAction(view, playable)
  if (view.drawnCardId !== null) return { type: 'KEEP_CARD', playerIndex }
  return { type: 'DRAW_CARD', playerIndex }
}
