/** Token bucket: allows short bursts, limits the sustained message rate per connection. */
export class RateLimiter {
  private tokens: number
  private last: number
  private readonly capacity: number
  private readonly refillPerSecond: number
  private readonly now: () => number

  constructor(capacity: number, refillPerSecond: number, now: () => number = Date.now) {
    this.capacity = capacity
    this.refillPerSecond = refillPerSecond
    this.now = now
    this.tokens = capacity
    this.last = now()
  }

  tryTake(): boolean {
    const current = this.now()
    const refill = ((current - this.last) / 1000) * this.refillPerSecond
    this.tokens = Math.min(this.capacity, this.tokens + refill)
    this.last = current
    if (this.tokens < 1) return false
    this.tokens -= 1
    return true
  }
}
