export const TOTAL_DAYS = 24;
export const DATE_LOCK_ENABLED = true;

const ALL_DAYS = () =>
  new Set(Array.from({ length: TOTAL_DAYS }, (_, index) => index + 1));
const NO_DAYS = () => new Set();

export function isDevOverride(search = "") {
  return new URLSearchParams(search).get("dev") === "1";
}

/**
 * Date gating for the current season:
 * - before December: locked,
 * - December: days up to today are free,
 * - from December 25: everything is free,
 * - an older season stays open until a new season is started,
 * - a season in the future is locked,
 * - `?dev=1` (or the master toggle) opens everything.
 */
export function getDateUnlockedDays(state, now = new Date(), devOverride = false) {
  if (!DATE_LOCK_ENABLED || devOverride) return ALL_DAYS();

  const currentYear = now.getFullYear();

  if (state.season < currentYear) return ALL_DAYS();
  if (state.season > currentYear) return NO_DAYS();

  if (now.getMonth() !== 11) return NO_DAYS();

  const maxDay = Math.min(now.getDate(), TOTAL_DAYS);
  return new Set(Array.from({ length: maxDay }, (_, index) => index + 1));
}

export function getDateHint(state, now = new Date(), devOverride = false) {
  if (devOverride) return "Testmodus: Alle Türchen sind geöffnet.";

  const currentYear = now.getFullYear();

  if (state.season > currentYear) {
    return "Dieser Kalender gehört zu einer zukünftigen Saison.";
  }

  if (state.season === currentYear && now.getMonth() < 11) {
    return "Der Kalender startet am 1. Dezember.";
  }

  return "";
}
