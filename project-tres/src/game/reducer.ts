import { shuffle } from './random'
import {
  canCallTres,
  canDraw,
  isCardPlayable,
  isPlayersTurn,
  penaltyOf,
  seatAfter,
  TRES_HAND_SIZE,
} from './rules'
import { createRound } from './setup'
import type { Card, Color, GameAction, GameEvent, GameState } from './types'

const NEXT_SEAT = 1
const SKIP_SEAT = 2
export const TRES_PENALTY = 2

function replaceHand(state: GameState, playerIndex: number, hand: Card[]): GameState {
  const players = state.players.map((player, index) =>
    index === playerIndex ? { ...player, hand } : player,
  )
  return { ...state, players }
}

function advance(state: GameState, steps: number): GameState {
  return {
    ...state,
    currentPlayerIndex: seatAfter(state, steps),
    drawnCardId: null,
    tresAnnounced: null,
  }
}

/** Empty draw pile: everything below the top discard is reshuffled into a new draw pile. */
function refillDrawPile(state: GameState): GameState {
  const top = state.discardPile[state.discardPile.length - 1]
  const shuffled = shuffle(state.discardPile.slice(0, -1), state.rngState)
  return { ...state, drawPile: shuffled.items, discardPile: [top], rngState: shuffled.rngState }
}

/** Draws up to `count` cards; stops early if not even a reshuffle provides more. */
function drawCards(state: GameState, playerIndex: number, count: number) {
  let next = state
  const drawn: Card[] = []
  while (drawn.length < count) {
    if (next.drawPile.length === 0) next = refillDrawPile(next)
    if (next.drawPile.length === 0) break
    drawn.push(next.drawPile[next.drawPile.length - 1])
    next = { ...next, drawPile: next.drawPile.slice(0, -1) }
  }
  const hand = [...next.players[playerIndex].hand, ...drawn]
  return { state: replaceHand(next, playerIndex, hand), drawn }
}

function stepsAfterPlay(state: GameState, card: Card): number {
  if (card.type === 'skip') return SKIP_SEAT
  if (card.type === 'reverse' && state.players.length === 2) return SKIP_SEAT
  return NEXT_SEAT
}

function applyCardEffect(state: GameState, card: Card): GameState {
  const direction =
    card.type === 'reverse' ? (-state.direction as GameState['direction']) : state.direction
  const turned = { ...state, direction, pendingPenalty: state.pendingPenalty + penaltyOf(card) }
  return advance(turned, stepsAfterPlay(turned, card))
}

function resolveColor(card: Card, chosenColor: Color | undefined): Color | null {
  if (card.color !== 'wild') return card.color
  return chosenColor ?? null
}

function playCard(state: GameState, playerIndex: number, cardId: string, chosenColor?: Color) {
  const hand = state.players[playerIndex]?.hand ?? []
  const card = hand.find((candidate) => candidate.id === cardId)
  if (!isPlayersTurn(state, playerIndex) || !card || !isCardPlayable(card, state)) return state
  const color = resolveColor(card, chosenColor)
  if (color === null) return state
  const played: GameState = {
    ...replaceHand(
      state,
      playerIndex,
      hand.filter((candidate) => candidate.id !== cardId),
    ),
    discardPile: [...state.discardPile, card],
    currentColor: color,
    events: [
      { type: 'played', playerIndex, card, chosenColor: card.color === 'wild' ? color : null },
    ],
  }
  if (played.players[playerIndex].hand.length === 0) return finishRound(played, playerIndex)
  return applyCardEffect(openTresWindow(played, playerIndex), card)
}

/** Going down to one card opens the "Tres!" window; bots always call correctly right away. */
function openTresWindow(state: GameState, playerIndex: number): GameState {
  if (state.players[playerIndex].hand.length !== TRES_HAND_SIZE) return state
  const isBot = state.players[playerIndex].isBot
  const announced = state.tresAnnounced === playerIndex
  const events: GameEvent[] = isBot ? [{ type: 'tres-called', playerIndex }] : []
  return {
    ...state,
    tresCall: { playerIndex, called: isBot || announced },
    events: [...state.events, ...events],
  }
}

function callTres(state: GameState, playerIndex: number): GameState {
  if (!canCallTres(state, playerIndex)) return state
  const call = state.tresCall
  const events: GameEvent[] = [...state.events, { type: 'tres-called', playerIndex }]
  if (call?.playerIndex === playerIndex)
    return { ...state, tresCall: { ...call, called: true }, events }
  return { ...state, tresAnnounced: playerIndex, events }
}

/**
 * The window closes when the next turn begins. A missed call costs TRES_PENALTY cards;
 * if the hand size changed in the meantime the call simply lapses.
 */
function closeTresWindow(state: GameState): { state: GameState; events: GameEvent[] } {
  const call = state.tresCall
  if (!call) return { state, events: [] }
  const cleared = { ...state, tresCall: null }
  const handSize = state.players[call.playerIndex].hand.length
  if (call.called || handSize !== TRES_HAND_SIZE) return { state: cleared, events: [] }
  const result = drawCards(cleared, call.playerIndex, TRES_PENALTY)
  const count = result.drawn.length
  return {
    state: result.state,
    events: [{ type: 'tres-penalty', playerIndex: call.playerIndex, count }],
  }
}

/** Going out wins immediately, even with a draw card: its penalty is dropped. */
function finishRound(state: GameState, winnerIndex: number): GameState {
  return {
    ...state,
    phase: 'round-over',
    winnerIndex,
    pendingPenalty: 0,
    drawnCardId: null,
    tresCall: null,
    tresAnnounced: null,
  }
}

function drawOne(state: GameState, playerIndex: number): GameState {
  if (!canDraw(state, playerIndex)) return state
  const result = drawCards(state, playerIndex, 1)
  const drawnCard = result.drawn[0]
  const next: GameState = {
    ...result.state,
    events: [{ type: 'drew', playerIndex, count: result.drawn.length }],
  }
  if (drawnCard && isCardPlayable(drawnCard, next)) return { ...next, drawnCardId: drawnCard.id }
  return advance(next, NEXT_SEAT)
}

function keepCard(state: GameState, playerIndex: number): GameState {
  if (!isPlayersTurn(state, playerIndex) || state.drawnCardId === null) return state
  return advance({ ...state, events: [{ type: 'kept', playerIndex }] }, NEXT_SEAT)
}

function takePenalty(state: GameState, playerIndex: number): GameState {
  if (!isPlayersTurn(state, playerIndex) || state.pendingPenalty === 0) return state
  const result = drawCards(state, playerIndex, state.pendingPenalty)
  const count = result.drawn.length
  const settled: GameState = {
    ...result.state,
    pendingPenalty: 0,
    events: [{ type: 'took-penalty', playerIndex, count }],
  }
  return advance(settled, NEXT_SEAT)
}

type TurnAction = Exclude<GameAction, { type: 'NEW_ROUND' } | { type: 'CALL_TRES' }>

function applyTurnAction(state: GameState, action: TurnAction): GameState {
  switch (action.type) {
    case 'PLAY_CARD':
      return playCard(state, action.playerIndex, action.cardId, action.chosenColor)
    case 'DRAW_CARD':
      return drawOne(state, action.playerIndex)
    case 'KEEP_CARD':
      return keepCard(state, action.playerIndex)
    case 'TAKE_PENALTY':
      return takePenalty(state, action.playerIndex)
  }
}

/** A valid turn action begins the next turn, which first closes any open "Tres!" window. */
function handleTurnAction(state: GameState, action: TurnAction): GameState {
  const closed = closeTresWindow(state)
  const next = applyTurnAction(closed.state, action)
  if (next === closed.state) return state
  return { ...next, events: [...closed.events, ...next.events] }
}

/** Pure state machine: every rule of tres lives here. Invalid actions return the state unchanged. */
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'NEW_ROUND':
      return createRound(action.botCount, action.seed)
    case 'CALL_TRES':
      return callTres(state, action.playerIndex)
    default:
      return handleTurnAction(state, action)
  }
}
