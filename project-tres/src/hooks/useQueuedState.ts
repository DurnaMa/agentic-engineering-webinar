import { useState } from 'react'
import { advanceStateQueue, createStateQueue, enqueueState } from '../pacing/stateQueue'

/**
 * Shows incoming states one after another: the next one waits until the shown state has settled
 * (its cards have landed). `pending` is true while states wait, so the table stays locked.
 * The queue is adjusted while rendering (React's pattern for state derived from props).
 */
export function useQueuedState<T>(incoming: T, settled: T | null): { shown: T; pending: boolean } {
  const [queue, setQueue] = useState(() => createStateQueue(incoming))
  const [lastIncoming, setLastIncoming] = useState(incoming)
  let next = queue
  if (incoming !== lastIncoming) {
    setLastIncoming(incoming)
    next = enqueueState(next, incoming)
  }
  next = advanceStateQueue(next, settled)
  if (next !== queue) setQueue(next)
  return { shown: next.shown, pending: next.waiting.length > 0 }
}
