export const STORAGE_KEY = "advent-calendar-state-v1";
export const STATE_VERSION = 1;
export const TOTAL_DAYS = 24;

function randomSeed() {
  return Math.floor(Math.random() * 0xffffffff);
}

function normalizeDays(value) {
  if (!Array.isArray(value)) return [];
  const unique = new Set(
    value
      .map((day) => Number(day))
      .filter((day) => Number.isInteger(day) && day >= 1 && day <= TOTAL_DAYS)
  );
  return [...unique].sort((a, b) => a - b);
}

export function createInitialState(now = new Date()) {
  return {
    version: STATE_VERSION,
    season: now.getFullYear(),
    solvedDays: [],
    gridSeed: randomSeed(),
    soundEnabled: false,
    introSeen: false,
    seasonPromptDismissedYear: null
  };
}

export function normalizeState(raw, now = new Date()) {
  const fallback = createInitialState(now);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fallback;

  return {
    version: STATE_VERSION,
    season: Number.isInteger(raw.season) ? raw.season : fallback.season,
    solvedDays: normalizeDays(raw.solvedDays),
    gridSeed: Number.isInteger(raw.gridSeed)
      ? raw.gridSeed >>> 0
      : fallback.gridSeed,
    soundEnabled: raw.soundEnabled === true,
    introSeen: raw.introSeen === true,
    seasonPromptDismissedYear: Number.isInteger(raw.seasonPromptDismissedYear)
      ? raw.seasonPromptDismissedYear
      : null
  };
}

export function loadState(now = new Date()) {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return createInitialState(now);
    return normalizeState(JSON.parse(stored), now);
  } catch {
    return createInitialState(now);
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable (private mode, blocked site data).
    // The in-memory state still works for the current session.
  }
}

function freshSeason(state, now) {
  return {
    ...state,
    season: now.getFullYear(),
    solvedDays: [],
    gridSeed: randomSeed(),
    seasonPromptDismissedYear: null
  };
}

export function resetProgress(state, now = new Date()) {
  return freshSeason(state, now);
}

export function startNewSeason(state, now = new Date()) {
  return freshSeason(state, now);
}
