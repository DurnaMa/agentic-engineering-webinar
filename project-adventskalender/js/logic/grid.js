export const TOTAL_DAYS = 24;

/**
 * Row-major order of a 6 x 6 tiling. On desktop the browser reproduces the
 * intended irregular layout; on smaller screens the spans reflow.
 */
const LAYOUT = [
  "normal",
  "wide",
  "normal",
  "tall",
  "normal",
  "normal",
  "big",
  "normal",
  "normal",
  "normal",
  "wide",
  "normal",
  "tall",
  "normal",
  "tall",
  "wide",
  "normal",
  "normal",
  "wide",
  "tall",
  "normal",
  "wide",
  "normal",
  "normal"
];

function mulberry32(seed) {
  let value = seed >>> 0;
  return function random() {
    value += 0x6d2b79f5;
    let next = value;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle(items, seed) {
  const result = [...items];
  const random = mulberry32(seed);

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }

  return result;
}

/**
 * Day 24 always keeps the big tile. The remaining days are shuffled across
 * the other positions, so the layout stays stable while the numbers move.
 */
export function buildGrid(seed) {
  const shuffledDays = seededShuffle(
    Array.from({ length: TOTAL_DAYS - 1 }, (_, index) => index + 1),
    seed
  );
  let dayIndex = 0;

  return LAYOUT.map((size) => {
    if (size === "big") {
      return { day: TOTAL_DAYS, size };
    }

    const day = shuffledDays[dayIndex];
    dayIndex += 1;
    return { day, size };
  });
}
