import { COLORS, type Card, type CardType, type Color } from './types'

export const DECK_SIZE = 108
export const WILD_COPIES = 4
const ACTION_TYPES: CardType[] = ['skip', 'reverse', 'draw-two']

function numberCards(color: Color): Card[] {
  const zero: Card = { id: `${color}-0`, color, type: 'number', value: 0 }
  const others = [1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((value) =>
    ['a', 'b'].map((copy): Card => ({
      id: `${color}-${value}-${copy}`,
      color,
      type: 'number',
      value,
    })),
  )
  return [zero, ...others]
}

function actionCards(color: Color): Card[] {
  return ACTION_TYPES.flatMap((type) =>
    ['a', 'b'].map((copy): Card => ({ id: `${color}-${type}-${copy}`, color, type, value: null })),
  )
}

function wildCards(type: 'wild' | 'wild-draw-four'): Card[] {
  return Array.from({ length: WILD_COPIES }, (_, index) => ({
    id: `${type}-${index + 1}`,
    color: 'wild',
    type,
    value: null,
  }))
}

/** Full, unshuffled 108-card deck: per colour one 0, two each of 1–9, skip, reverse, draw two. */
export function createDeck(): Card[] {
  const coloured = COLORS.flatMap((color) => [...numberCards(color), ...actionCards(color)])
  return [...coloured, ...wildCards('wild'), ...wildCards('wild-draw-four')]
}
