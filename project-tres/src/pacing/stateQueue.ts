/**
 * Waiting line for game states that arrive while cards are still flying, so updates from the
 * server are shown one after another instead of making cards jump.
 */
export interface StateQueue<T> {
  shown: T
  waiting: readonly T[]
}

/** More waiting states than this means we fell behind: older ones are skipped. */
export const MAX_WAITING_STATES = 3

export function createStateQueue<T>(initial: T): StateQueue<T> {
  return { shown: initial, waiting: [] }
}

/** Adds a newly received state; repeats of the last known state are ignored. */
export function enqueueState<T>(queue: StateQueue<T>, state: T): StateQueue<T> {
  const lastKnown = queue.waiting.at(-1) ?? queue.shown
  if (state === lastKnown) return queue
  return { ...queue, waiting: [...queue.waiting, state].slice(-MAX_WAITING_STATES) }
}

/**
 * Shows the next waiting state once the shown one has settled (all its cards landed).
 * Waiting for the shown state itself, not just "nothing moves", avoids skipping a state whose
 * flights have not started yet.
 */
export function advanceStateQueue<T>(queue: StateQueue<T>, settled: T | null): StateQueue<T> {
  if (settled !== queue.shown || queue.waiting.length === 0) return queue
  const [next, ...rest] = queue.waiting
  return { shown: next, waiting: rest }
}
