import { isCardPlayable, topCard } from './rules'
import {
  COLORS,
  type Card,
  type CardType,
  type Color,
  type GameAction,
  type GameState,
} from './types'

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

/** Number of cards per colour in the hand, ignoring `exclude` (the card about to be played). */
function colorCounts(hand: Card[], exclude?: Card): Map<Color, number> {
  const counts = new Map<Color, number>(COLORS.map((color) => [color, 0]))
  hand.forEach((card) => {
    if (card !== exclude && card.color !== 'wild')
      counts.set(card.color, counts.get(card.color)! + 1)
  })
  return counts
}

/** Most frequent colour in the hand; ties keep the palette order. */
function favouriteColor(hand: Card[], exclude?: Card): Color {
  const counts = colorCounts(hand, exclude)
  return COLORS.reduce((best, color) => (counts.get(color)! > counts.get(best)! ? color : best))
}

/**
 * Lower rank = played first. Coloured special cards are preferred, then number cards;
 * wild cards come last because they fit any situation and are worth keeping.
 */
const RANK_BY_TYPE: Record<CardType, number> = {
  skip: 0,
  reverse: 0,
  'draw-two': 0,
  number: 1,
  wild: 2,
  'wild-draw-four': 3,
}

/** Within the same rank, cards of the colour the bot holds most are preferred (keeps that colour). */
function pickBestCard(cards: Card[], hand: Card[]): Card {
  const counts = colorCounts(hand)
  const score = (card: Card) => (card.color === 'wild' ? 0 : counts.get(card.color)!)
  return [...cards].sort(
    (a, b) => RANK_BY_TYPE[a.type] - RANK_BY_TYPE[b.type] || score(b) - score(a),
  )[0]
}

function playAction(view: BotView, card: Card): GameAction {
  const chosenColor = card.color === 'wild' ? favouriteColor(view.hand, card) : undefined
  return { type: 'PLAY_CARD', playerIndex: view.playerIndex, cardId: card.id, chosenColor }
}

/** Open penalty: always stack if possible (Draw Two before Wild Draw Four), otherwise take it. */
function respondToPenalty(view: BotView, playable: Card[]): GameAction {
  if (playable.length === 0) return { type: 'TAKE_PENALTY', playerIndex: view.playerIndex }
  const drawTwo = playable.find((card) => card.type === 'draw-two')
  return playAction(view, drawTwo ?? playable[0])
}

/**
 * Simple, fair bot heuristic: decides only from its own hand and public table information.
 * A fitting drawn card is always played.
 */
export function chooseBotAction(view: BotView): GameAction {
  const playable = view.hand.filter((card) => view.canPlay(card))
  if (view.pendingPenalty > 0) return respondToPenalty(view, playable)
  if (playable.length > 0) return playAction(view, pickBestCard(playable, view.hand))
  if (view.drawnCardId !== null) return { type: 'KEEP_CARD', playerIndex: view.playerIndex }
  return { type: 'DRAW_CARD', playerIndex: view.playerIndex }
}
