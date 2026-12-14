import { topCard } from '../game/rules'
import { HUMAN_INDEX } from '../game/setup'
import type { Card, CardType, Color, GameEvent, GameState } from '../game/types'

interface ColorInfo {
  name: string
}

/** Display names of the own neutral palette; the matching shapes live in ColorShape. */
export const COLOR_INFO: Record<Color, ColorInfo> = {
  red: { name: 'Koralle' },
  yellow: { name: 'Safran' },
  green: { name: 'Petrol' },
  blue: { name: 'Indigo' },
}

interface TypeInfo {
  name: string
  symbol: string
  /** Short explanation shown as tooltip on special cards. */
  hint: string
}

const TYPE_INFO: Record<Exclude<CardType, 'number'>, TypeInfo> = {
  skip: { name: 'Aussetzen', symbol: '⊘', hint: 'Der oder die Nächste setzt aus.' },
  reverse: {
    name: 'Richtungswechsel',
    symbol: '⇄',
    hint: 'Die Spielrichtung dreht sich (zu zweit wie Aussetzen).',
  },
  'draw-two': {
    name: 'Zieh zwei',
    symbol: '+2',
    hint: 'Der oder die Nächste nimmt 2 Karten auf oder stapelt.',
  },
  wild: { name: 'Farbwahl', symbol: '✦', hint: 'Passt immer – du wählst die neue Farbe.' },
  'wild-draw-four': {
    name: 'Farbwahl Zieh vier',
    symbol: '+4',
    hint: 'Passt immer – du wählst die Farbe, der oder die Nächste nimmt 4 auf oder stapelt.',
  },
}

/** Tooltip text for special cards; null for number cards. */
export function cardHint(card: Card): string | null {
  return card.type === 'number' ? null : TYPE_INFO[card.type].hint
}

export function cardSymbol(card: Card): string {
  return card.type === 'number' ? String(card.value) : TYPE_INFO[card.type].symbol
}

export function cardLabel(card: Card): string {
  if (card.color === 'wild') return TYPE_INFO[card.type as 'wild' | 'wild-draw-four'].name
  const colorName = COLOR_INFO[card.color].name
  return card.type === 'number'
    ? `${colorName} ${card.value}`
    : `${colorName} ${TYPE_INFO[card.type].name}`
}

function cardsWord(count: number): string {
  return count === 1 ? 'eine Karte' : `${count} Karten`
}

/** Picks the verb form for "Du" vs. a bot name. */
function conjugate(
  state: GameState,
  playerIndex: number,
  duForm: string,
  otherForm: string,
): string {
  const isHuman = playerIndex === HUMAN_INDEX
  return `${state.players[playerIndex].name} ${isHuman ? duForm : otherForm}`
}

function describePlay(state: GameState, event: Extract<GameEvent, { type: 'played' }>): string {
  const base = `${conjugate(state, event.playerIndex, 'legst', 'legt')} ${cardLabel(event.card)}`
  return event.chosenColor ? `${base} und wählt ${COLOR_INFO[event.chosenColor].name}.` : `${base}.`
}

function describeDraw(state: GameState, event: Extract<GameEvent, { type: 'drew' }>): string {
  if (event.count === 0)
    return `${conjugate(state, event.playerIndex, 'kannst', 'kann')} nicht ziehen – kein Stapel mehr.`
  return `${conjugate(state, event.playerIndex, 'ziehst', 'zieht')} eine Karte.`
}

function describeSingleEvent(state: GameState, event: GameEvent): string {
  switch (event.type) {
    case 'round-started':
      return 'Neue Runde gestartet.'
    case 'played':
      return describePlay(state, event)
    case 'drew':
      return describeDraw(state, event)
    case 'took-penalty':
      return `${conjugate(state, event.playerIndex, 'nimmst', 'nimmt')} ${cardsWord(event.count)} Strafe auf.`
    case 'kept':
      return `${conjugate(state, event.playerIndex, 'behältst', 'behält')} die gezogene Karte.`
    case 'tres-called':
      return `${conjugate(state, event.playerIndex, 'rufst', 'ruft')} „Tres!“`
    case 'tres-penalty':
      return `${conjugate(state, event.playerIndex, 'hast', 'hat')} „Tres!“ vergessen und ${event.playerIndex === HUMAN_INDEX ? 'ziehst' : 'zieht'} ${cardsWord(event.count)}.`
  }
}

export function describeEvent(state: GameState): string {
  return state.events.map((event) => describeSingleEvent(state, event)).join(' ')
}

function describeHumanTurn(state: GameState): string {
  if (state.pendingPenalty > 0)
    return `Du bist dran: Strafe ${state.pendingPenalty} offen – stapeln oder aufnehmen.`
  if (state.drawnCardId !== null) return 'Du bist dran: gezogene Karte spielen oder behalten.'
  const colorName = COLOR_INFO[state.currentColor].name
  const top = topCard(state)
  if (top.color === 'wild') return `Du bist dran. Lege ${colorName} oder eine Farbwahl-Karte.`
  return `Du bist dran. Lege ${colorName} oder ${cardSymbol(top)}.`
}

export function describeTurn(state: GameState): string {
  if (state.phase === 'round-over') return describeWinner(state)
  if (state.currentPlayerIndex === HUMAN_INDEX) return describeHumanTurn(state)
  return `${state.players[state.currentPlayerIndex].name} ist dran …`
}

export function describeWinner(state: GameState): string {
  if (state.winnerIndex === HUMAN_INDEX) return 'Du hast gewonnen!'
  return `${state.players[state.winnerIndex ?? 0].name} gewinnt diese Runde.`
}

export function cardCountLabel(count: number): string {
  return count === 1 ? '1 Karte' : `${count} Karten`
}
