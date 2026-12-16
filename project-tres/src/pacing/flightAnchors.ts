import type { FlightAnchor } from './flights'

/** Places on the table that are marked in the markup and looked up when a flight is measured. */
type TableAnchor = 'draw-pile' | 'discard' | 'hand'

/** Markup attributes for a fixed place on the table. */
export function tableAnchorAttributes(anchor: TableAnchor) {
  return { 'data-flight-anchor': anchor }
}

/** Markup attributes for an opponent's seat. */
export function seatAnchorAttributes(seatIndex: number) {
  return { 'data-flight-seat': seatIndex }
}

/** Markup attributes for a card in the viewer's hand. */
export function handCardAnchorAttributes(cardId: string) {
  return { 'data-card-id': cardId }
}

export const HAND_CARD_SELECTOR = '[data-card-id]'
export const HAND_SELECTOR = '[data-flight-anchor="hand"]'

/** CSS selector that finds the element marked for `anchor`. */
export function anchorSelector(anchor: FlightAnchor): string {
  if (anchor.kind === 'hand-card') return `[data-card-id="${CSS.escape(anchor.cardId)}"]`
  if (anchor.kind === 'seat') return `[data-flight-seat="${anchor.seat}"]`
  return `[data-flight-anchor="${anchor.kind}"]`
}

/** Card id of a hand slot found via `HAND_CARD_SELECTOR`. */
export function readHandCardId(element: HTMLElement): string | undefined {
  return element.dataset.cardId
}
