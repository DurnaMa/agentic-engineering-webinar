import { isCardPlayable, seatAfter, topCard } from './rules'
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
  /** Card count of the player who is next in the current direction (public information). */
  nextPlayerCardCount: number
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
    nextPlayerCardCount: state.players[seatAfter(state, 1)].hand.length,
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
function pickBestCard(cards: Card[], hand: Card[]): Card | undefined {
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

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]
export const DEFAULT_DIFFICULTY: Difficulty = 'medium'

/** Returns a value in [0, 1); injectable so tests can make the easy bot deterministic. */
export type RandomSource = () => number

const EASY_STACK_CHANCE = 0.5
const HARD_THREAT_CARD_COUNT = 2
/** Order in which the hard bot slows down a player who is about to go out. */
const HARD_BLOCKING_ORDER: CardType[] = ['draw-two', 'skip', 'wild-draw-four']

function fallbackAction(view: BotView): GameAction {
  if (view.drawnCardId !== null) return { type: 'KEEP_CARD', playerIndex: view.playerIndex }
  return { type: 'DRAW_CARD', playerIndex: view.playerIndex }
}

function pickRandom<T>(items: readonly T[], random: RandomSource): T {
  return items[Math.floor(random() * items.length)]
}

/** Medium: special cards first, keep the most frequent colour, wild cards last. */
function chooseMediumAction(view: BotView, playable: Card[]): GameAction {
  if (view.pendingPenalty > 0) return respondToPenalty(view, playable)
  const best = pickBestCard(playable, view.hand)
  if (best) return playAction(view, best)
  return fallbackAction(view)
}

/** Easy: random fitting card, stacks only half of the time, random colour for wild cards. */
function chooseEasyAction(view: BotView, playable: Card[], random: RandomSource): GameAction {
  const { playerIndex } = view
  if (view.pendingPenalty > 0 && (playable.length === 0 || random() >= EASY_STACK_CHANCE)) {
    return { type: 'TAKE_PENALTY', playerIndex }
  }
  if (playable.length === 0) return fallbackAction(view)
  const card = pickRandom(playable, random)
  const chosenColor = card.color === 'wild' ? pickRandom(COLORS, random) : undefined
  return { type: 'PLAY_CARD', playerIndex, cardId: card.id, chosenColor }
}

/** Hard: like medium, but blocks the next player when they hold at most two cards. */
function chooseHardAction(view: BotView, playable: Card[]): GameAction {
  const threatened = view.nextPlayerCardCount <= HARD_THREAT_CARD_COUNT
  if (view.pendingPenalty === 0 && threatened) {
    for (const type of HARD_BLOCKING_ORDER) {
      const blocker = pickBestCard(
        playable.filter((card) => card.type === type),
        view.hand,
      )
      if (blocker) return playAction(view, blocker)
    }
  }
  return chooseMediumAction(view, playable)
}

/**
 * Fair bot: decides only from its own hand and public table information.
 * A fitting drawn card is always played (except by chance on easy).
 */
export function chooseBotAction(
  view: BotView,
  difficulty: Difficulty = DEFAULT_DIFFICULTY,
  random: RandomSource = Math.random,
): GameAction {
  const playable = view.hand.filter((card) => view.canPlay(card))
  if (difficulty === 'easy') return chooseEasyAction(view, playable, random)
  if (difficulty === 'hard') return chooseHardAction(view, playable)
  return chooseMediumAction(view, playable)
}
