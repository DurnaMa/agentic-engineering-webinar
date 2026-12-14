export const COLORS = ['red', 'yellow', 'green', 'blue'] as const

export type Color = (typeof COLORS)[number]
export type CardColor = Color | 'wild'
export type CardType = 'number' | 'skip' | 'reverse' | 'draw-two' | 'wild' | 'wild-draw-four'

export interface Card {
  id: string
  color: CardColor
  type: CardType
  value: number | null
}

export interface Player {
  name: string
  isBot: boolean
  hand: Card[]
}

export type Direction = 1 | -1
export type Phase = 'playing' | 'round-over'

export type GameEvent =
  | { type: 'round-started' }
  | { type: 'played'; playerIndex: number; card: Card; chosenColor: Color | null }
  | { type: 'drew'; playerIndex: number; count: number }
  | { type: 'took-penalty'; playerIndex: number; count: number }
  | { type: 'kept'; playerIndex: number }
  | { type: 'tres-called'; playerIndex: number }
  | { type: 'tres-penalty'; playerIndex: number; count: number }

/** Open "Tres!" window of the player who just went down to one card. */
export interface TresCall {
  playerIndex: number
  called: boolean
}

export interface GameState {
  players: Player[]
  /** Top of the pile is the last element. */
  drawPile: Card[]
  /** Top of the pile is the last element. */
  discardPile: Card[]
  currentColor: Color
  currentPlayerIndex: number
  direction: Direction
  /** Sum of stacked draw penalties waiting for the current player; 0 if none. */
  pendingPenalty: number
  /** Card drawn this turn that may still be played; the player can also keep it. */
  drawnCardId: string | null
  phase: Phase
  winnerIndex: number | null
  /** What happened in the last transition, in order (e.g. a missed-call penalty, then a move). */
  events: GameEvent[]
  tresCall: TresCall | null
  /** Player who called "Tres!" in advance during the current turn (two cards left); null if none. */
  tresAnnounced: number | null
  /** State of the seeded random generator, keeps the reducer pure. */
  rngState: number
}

export type GameAction =
  | { type: 'NEW_ROUND'; botCount: number; seed: number }
  | { type: 'PLAY_CARD'; playerIndex: number; cardId: string; chosenColor?: Color }
  | { type: 'DRAW_CARD'; playerIndex: number }
  | { type: 'KEEP_CARD'; playerIndex: number }
  | { type: 'TAKE_PENALTY'; playerIndex: number }
  | { type: 'CALL_TRES'; playerIndex: number }
