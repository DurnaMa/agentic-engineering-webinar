import { describe, expect, it } from 'vitest'
import { advanceStateQueue, createStateQueue, enqueueState, MAX_WAITING_STATES } from './stateQueue'

describe('state queue', () => {
  it('shows waiting states one after another, each once the shown one has settled', () => {
    let queue = enqueueState(enqueueState(createStateQueue('a'), 'b'), 'c')
    expect(advanceStateQueue(queue, null)).toBe(queue)
    queue = advanceStateQueue(queue, 'a')
    expect(queue).toEqual({ shown: 'b', waiting: ['c'] })
    expect(advanceStateQueue(queue, 'a')).toBe(queue)
    expect(advanceStateQueue(queue, 'b')).toEqual({ shown: 'c', waiting: [] })
  })

  it('ignores repeats of the last known state', () => {
    const queue = createStateQueue('a')
    expect(enqueueState(queue, 'a')).toBe(queue)
    const withB = enqueueState(queue, 'b')
    expect(enqueueState(withB, 'b')).toBe(withB)
  })

  it('skips older states when it falls too far behind', () => {
    let queue = createStateQueue(0)
    for (let state = 1; state <= MAX_WAITING_STATES + 2; state++) queue = enqueueState(queue, state)
    expect(queue.waiting).toEqual([3, 4, 5])
  })
})
