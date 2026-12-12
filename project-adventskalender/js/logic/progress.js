export const TOTAL_DAYS = 24;

export function isSolved(state, day) {
  return state.solvedDays.includes(day);
}

export function getSolvedCount(state) {
  return state.solvedDays.length;
}

/**
 * The lowest unsolved day is the only playable one. If that day is not
 * unlocked yet, none of the later days may be played either.
 */
export function getNextPlayableDay(state, unlockedDays) {
  for (let day = 1; day <= TOTAL_DAYS; day += 1) {
    if (!isSolved(state, day)) {
      return unlockedDays.has(day) ? day : null;
    }
  }
  return null;
}

export function getTileState(state, day, unlockedDays) {
  if (isSolved(state, day)) return "solved";

  const nextPlayableDay = getNextPlayableDay(state, unlockedDays);
  if (nextPlayableDay === day) return "available";
  if (unlockedDays.has(day)) return "waiting";
  return "locked";
}

export function solveDay(state, day) {
  if (isSolved(state, day)) return state;
  return {
    ...state,
    solvedDays: [...state.solvedDays, day].sort((a, b) => a - b)
  };
}

export function isComplete(state) {
  return state.solvedDays.length === TOTAL_DAYS;
}

export function getProgressPercent(state) {
  return Math.round((getSolvedCount(state) / TOTAL_DAYS) * 100);
}
