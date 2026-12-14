/** Seeded PRNG (mulberry32). Returns the next value in [0, 1) and the advanced state. */
export function nextRandom(rngState: number): { value: number; rngState: number } {
  const next = (rngState + 0x6d2b79f5) | 0
  let t = next
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296
  return { value, rngState: next }
}

/** Fisher-Yates shuffle without mutating the input. */
export function shuffle<T>(
  items: readonly T[],
  rngState: number,
): { items: T[]; rngState: number } {
  const result = [...items]
  let state = rngState
  for (let i = result.length - 1; i > 0; i--) {
    const random = nextRandom(state)
    state = random.rngState
    const j = Math.floor(random.value * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return { items: result, rngState: state }
}
