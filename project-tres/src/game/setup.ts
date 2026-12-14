import { createDeck } from './deck'
import { shuffle } from './random'
import type { Card, GameState, Player } from './types'

export const HAND_SIZE = 7
export const MIN_BOTS = 1
export const MAX_BOTS = 3
export const DEFAULT_BOTS = 2
export const HUMAN_INDEX = 0
export const HUMAN_NAME = 'Du'

export function clampBotCount(botCount: number): number {
  if (!Number.isInteger(botCount)) return DEFAULT_BOTS
  return Math.min(MAX_BOTS, Math.max(MIN_BOTS, botCount))
}

function createPlayers(botCount: number): Player[] {
  const human: Player = { name: HUMAN_NAME, isBot: false, hand: [] }
  const bots = Array.from({ length: botCount }, (_, index) => ({
    name: `Bot ${index + 1}`,
    isBot: true,
    hand: [] as Card[],
  }))
  return [human, ...bots]
}

/** Deals HAND_SIZE cards to every player, one at a time, from the top of the pile. */
function deal(players: Player[], pile: Card[]): Player[] {
  const hands: Card[][] = players.map(() => [])
  for (let round = 0; round < HAND_SIZE; round++) {
    hands.forEach((hand) => hand.push(pile.pop()!))
  }
  return players.map((player, index) => ({ ...player, hand: hands[index] }))
}

/** The starting card must be a number card: anything else goes back, the pile is reshuffled. */
function revealStartCard(pile: Card[], rngState: number) {
  let drawPile = pile
  let state = rngState
  while (drawPile[drawPile.length - 1].type !== 'number') {
    const shuffled = shuffle(drawPile, state)
    drawPile = shuffled.items
    state = shuffled.rngState
  }
  const startCard = drawPile[drawPile.length - 1]
  return { startCard, drawPile: drawPile.slice(0, -1), rngState: state }
}

export function createRound(botCount: number, seed: number): GameState {
  return createRoundForSeats(createPlayers(clampBotCount(botCount)), seed)
}

export interface SeatSetup {
  name: string
  isBot: boolean
}

/**
 * Starts a round for any seating (2–4 players), e.g. a multiplayer table; seat 0 begins.
 * A pre-shuffled deck (e.g. shuffled with a secure RNG on the server) replaces the seeded shuffle.
 */
export function createRoundForSeats(
  seats: readonly SeatSetup[],
  seed: number,
  shuffledDeck?: readonly Card[],
): GameState {
  const shuffled = shuffledDeck
    ? { items: [...shuffledDeck], rngState: seed }
    : shuffle(createDeck(), seed)
  const pile = [...shuffled.items]
  const players = deal(
    seats.map((seat) => ({ name: seat.name, isBot: seat.isBot, hand: [] })),
    pile,
  )
  const { startCard, drawPile, rngState } = revealStartCard(pile, shuffled.rngState)
  return {
    players,
    drawPile,
    discardPile: [startCard],
    currentColor: startCard.color as GameState['currentColor'],
    currentPlayerIndex: 0,
    direction: 1,
    pendingPenalty: 0,
    drawnCardId: null,
    phase: 'playing',
    winnerIndex: null,
    events: [{ type: 'round-started' }],
    tresCall: null,
    tresAnnounced: null,
    rngState,
  }
}
