/** Random 32-bit seed for a new round; kept outside the pure reducer. */
export function createSeed(): number {
  const buffer = new Uint32Array(1)
  crypto.getRandomValues(buffer)
  return buffer[0]
}
