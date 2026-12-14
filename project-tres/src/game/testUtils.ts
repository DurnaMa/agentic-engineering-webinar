import type { Card, CardColor, CardType, GameState, Player } from './types'

let counter = 0

export function card(
  color: CardColor,
  type: CardType = 'number',
  value: number | null = null,
): Card {
  counter += 1
  const resolvedValue = type === 'number' ? (value ?? 0) : null
  return {
    id: `${color}-${type}-${resolvedValue ?? 'x'}-${counter}`,
    color,
    type,
    value: resolvedValue,
  }
}

export function player(name: string, hand: Card[], isBot = true): Player {
  return { name, isBot, hand }
}

/** Minimal hand-built state: human + bots with given hands, top discard red 5. */
export function makeState(hands: Card[][], overrides: Partial<GameState> = {}): GameState {
  const players = hands.map((hand, index) =>
    player(index === 0 ? 'Du' : `Bot ${index}`, hand, index !== 0),
  )
  return {
    players,
    drawPile: [card('blue', 'number', 1), card('blue', 'number', 2), card('blue', 'number', 3)],
    discardPile: [card('red', 'number', 5)],
    currentColor: 'red',
    currentPlayerIndex: 0,
    direction: 1,
    pendingPenalty: 0,
    drawnCardId: null,
    phase: 'playing',
    winnerIndex: null,
    events: [{ type: 'round-started' }],
    tresCall: null,
    tresAnnounced: null,
    rngState: 42,
    ...overrides,
  }
}

export function filler(count: number): Card[] {
  return Array.from({ length: count }, () => card('green', 'number', 9))
}
