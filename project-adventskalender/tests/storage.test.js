import { describe, expect, it } from "vitest";
import {
  LEGACY_STORAGE_KEY,
  STORAGE_KEY,
  loadStore,
  saveStore
} from "../js/storage.js";
import { addProfile } from "../js/logic/profiles.js";

const NOW = new Date("2026-12-13T12:00:00");

function memoryStorage(initial = {}, { failWrites = false } = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => {
      if (failWrites) throw new Error("QuotaExceededError");
      data.set(key, String(value));
    },
    removeItem: (key) => data.delete(key)
  };
}

const legacyState = {
  version: 1,
  season: 2026,
  solvedDays: [1, 2, 3, 4, 5],
  gridSeed: 987654,
  soundEnabled: true,
  introSeen: true,
  seasonPromptDismissedYear: null
};

describe("loadStore", () => {
  it("creates a fresh store when nothing is stored", () => {
    const storage = memoryStorage();
    const store = loadStore(NOW, storage);
    expect(store.profiles).toHaveLength(1);
    expect(storage.data.size).toBe(0);
  });

  it("migrates the legacy state and removes the old key afterwards", () => {
    const storage = memoryStorage({
      [LEGACY_STORAGE_KEY]: JSON.stringify(legacyState)
    });

    const store = loadStore(NOW, storage);

    expect(store.profiles[0].solvedDays).toEqual([1, 2, 3, 4, 5]);
    expect(store.profiles[0].gridSeed).toBe(987654);
    expect(store.device).toEqual({ soundEnabled: true, introSeen: true });
    expect(storage.data.has(LEGACY_STORAGE_KEY)).toBe(false);
    expect(JSON.parse(storage.data.get(STORAGE_KEY))).toEqual(store);
  });

  it("keeps the legacy key when the new format cannot be saved", () => {
    const storage = memoryStorage(
      { [LEGACY_STORAGE_KEY]: JSON.stringify(legacyState) },
      { failWrites: true }
    );

    const store = loadStore(NOW, storage);

    expect(store.profiles[0].solvedDays).toEqual([1, 2, 3, 4, 5]);
    expect(storage.data.get(LEGACY_STORAGE_KEY)).toBe(JSON.stringify(legacyState));
    expect(storage.data.has(STORAGE_KEY)).toBe(false);
  });

  it("prefers the new format over leftover legacy data", () => {
    const family = addProfile(loadStore(NOW, memoryStorage()), {
      existingName: "Ich",
      name: "Lena"
    }).store;
    const storage = memoryStorage({
      [STORAGE_KEY]: JSON.stringify(family),
      [LEGACY_STORAGE_KEY]: JSON.stringify(legacyState)
    });

    const store = loadStore(NOW, storage);
    expect(store.profiles.map((p) => p.name)).toEqual(["Ich", "Lena"]);
  });

  it("falls back to a fresh store for corrupt JSON", () => {
    const storage = memoryStorage({ [STORAGE_KEY]: "{kaputt" });
    expect(loadStore(NOW, storage).profiles).toHaveLength(1);
  });

  it("works without any storage", () => {
    expect(loadStore(NOW, null).profiles).toHaveLength(1);
  });
});

describe("saveStore", () => {
  it("round-trips the store", () => {
    const storage = memoryStorage();
    const store = loadStore(NOW, storage);
    expect(saveStore(store, storage)).toBe(true);
    expect(loadStore(NOW, storage)).toEqual(store);
  });

  it("reports failed writes", () => {
    const storage = memoryStorage({}, { failWrites: true });
    expect(saveStore(loadStore(NOW, storage), storage)).toBe(false);
  });
});
