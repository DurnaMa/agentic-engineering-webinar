export const TOTAL_DAYS = 24;

/**
 * Epic 1 only enforces the sequential unlock: every day counts as
 * date-unlocked. Epic 2 replaces this with the advent date logic,
 * the `?dev=1` override and the catch-up rules.
 */
export function getUnlockedDays() {
  return new Set(
    Array.from({ length: TOTAL_DAYS }, (_, index) => index + 1)
  );
}
