import { createStore, migrateV1, normalizeStore } from "./logic/profiles.js";

export const STORAGE_KEY = "advent-calendar-state-v2";
export const LEGACY_STORAGE_KEY = "advent-calendar-state-v1";

function defaultStorage() {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    // Accessing localStorage can throw when site data is blocked.
    return null;
  }
}

function readJson(storage, key) {
  try {
    const stored = storage.getItem(key);
    return stored ? { found: true, value: JSON.parse(stored) } : { found: false };
  } catch {
    return { found: false };
  }
}

/**
 * Writes the store and reads it back. Returns true only if the stored
 * value matches, so callers can rely on it before touching older data.
 */
export function saveStore(store, storage = defaultStorage()) {
  if (!storage) return false;
  try {
    const serialized = JSON.stringify(store);
    storage.setItem(STORAGE_KEY, serialized);
    return storage.getItem(STORAGE_KEY) === serialized;
  } catch {
    // Storage can be unavailable (private mode, quota, blocked site data).
    // The in-memory state still works for the current session.
    return false;
  }
}

/**
 * Reads the current profile store without migrating or creating anything.
 * Returns null if no store has been saved yet or storage is unavailable.
 * Used to pick up changes made in other tabs before writing.
 */
export function readStore(now = new Date(), storage = defaultStorage()) {
  if (!storage) return null;
  const current = readJson(storage, STORAGE_KEY);
  return current.found ? normalizeStore(current.value, now) : null;
}

/**
 * Loads the profile store. If only the Epic 1/2 format exists, it is
 * migrated; the legacy key is removed only after the new format has been
 * saved successfully (see ADR 0003).
 */
export function loadStore(now = new Date(), storage = defaultStorage()) {
  if (!storage) return createStore(now);

  const current = readJson(storage, STORAGE_KEY);
  if (current.found) return normalizeStore(current.value, now);

  const legacy = readJson(storage, LEGACY_STORAGE_KEY);
  if (!legacy.found) return createStore(now);

  const store = migrateV1(legacy.value, now);
  if (saveStore(store, storage)) {
    try {
      storage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Keeping the legacy key is harmless: v2 takes precedence on load.
    }
  }
  return store;
}
