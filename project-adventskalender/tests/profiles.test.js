import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AVATARS,
  DEFAULT_AVATAR,
  MAX_PROFILES,
  addProfile,
  canDeleteProfile,
  createProfile,
  createProgress,
  createStore,
  deleteProfile,
  getActiveProfile,
  migrateV1,
  needsExistingName,
  normalizeProgress,
  normalizeStore,
  resetProgress,
  shouldShowProfilePicker,
  startNewSeason,
  switchProfile,
  updateActiveProfile,
  updateDevice,
  updateProfile,
  validateName
} from "../js/logic/profiles.js";
import { solveDay } from "../js/logic/progress.js";

const at = (iso) => new Date(`${iso}T12:00:00`);
const NOW = at("2026-12-13");

afterEach(() => {
  vi.restoreAllMocks();
});

function familyStore() {
  const first = addProfile(createStore(NOW), {
    existingName: "Mama",
    name: "Lena",
    avatar: "🐧"
  });
  return addProfile(first.store, { name: "Tom", avatar: "🦊" }).store;
}

describe("progress", () => {
  it("creates a valid initial progress", () => {
    const progress = createProgress(NOW);
    expect(progress.season).toBe(2026);
    expect(progress.solvedDays).toEqual([]);
    expect(progress.seasonPromptDismissedYear).toBeNull();
    expect(Number.isInteger(progress.gridSeed)).toBe(true);
  });

  it("normalizes corrupt progress", () => {
    const progress = normalizeProgress(
      {
        season: 2025,
        solvedDays: [3, 3, 99, "2", 1],
        gridSeed: 42,
        seasonPromptDismissedYear: 2027
      },
      NOW
    );
    expect(progress).toEqual({
      season: 2025,
      solvedDays: [1, 2, 3],
      gridSeed: 42,
      seasonPromptDismissedYear: 2027
    });
  });

  it("falls back for invalid input", () => {
    for (const value of [null, "kaputt", 42, [], {}]) {
      const progress = normalizeProgress(value, NOW);
      expect(progress.solvedDays).toEqual([]);
      expect(progress.season).toBe(2026);
    }
  });

  it("resets progress but keeps profile identity", () => {
    vi.spyOn(Math, "random").mockReturnValueOnce(0.1).mockReturnValueOnce(0.2);
    const profile = {
      ...createProfile({ name: "Lena", avatar: "🐧", id: "a" }, NOW),
      solvedDays: [1, 2],
      seasonPromptDismissedYear: 2026
    };
    const reset = resetProgress(profile, at("2027-01-01"));

    expect(reset.id).toBe("a");
    expect(reset.name).toBe("Lena");
    expect(reset.avatar).toBe("🐧");
    expect(reset.solvedDays).toEqual([]);
    expect(reset.season).toBe(2027);
    expect(reset.seasonPromptDismissedYear).toBeNull();
    expect(reset.gridSeed).not.toBe(profile.gridSeed);
  });

  it("starts a new season", () => {
    const profile = { ...createProfile({ id: "a" }, NOW), solvedDays: [1, 2] };
    const fresh = startNewSeason(profile, at("2027-12-01"));
    expect(fresh.solvedDays).toEqual([]);
    expect(fresh.season).toBe(2027);
    expect(fresh.id).toBe("a");
  });
});

describe("name validation", () => {
  const profiles = [{ id: "a", name: "Lena" }, { id: "b", name: null }];

  it("trims and collapses whitespace", () => {
    expect(validateName("  Oma   Gerda ", profiles)).toEqual({
      ok: true,
      value: "Oma Gerda"
    });
  });

  it("rejects empty names", () => {
    expect(validateName("   ", profiles).ok).toBe(false);
    expect(validateName(undefined, profiles).ok).toBe(false);
  });

  it("allows 20 characters and rejects 21", () => {
    expect(validateName("a".repeat(20), profiles).ok).toBe(true);
    expect(validateName("a".repeat(21), profiles).ok).toBe(false);
  });

  it("counts emoji as single characters", () => {
    expect(validateName("⭐".repeat(20), profiles).ok).toBe(true);
  });

  it("rejects duplicates case-insensitively", () => {
    const result = validateName("lena", profiles);
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/schon/);
  });

  it("allows keeping the own name when renaming", () => {
    expect(validateName("Lena", profiles, "a").ok).toBe(true);
  });
});

describe("store normalization", () => {
  it("creates a store with one unnamed default profile", () => {
    const store = createStore(NOW);
    expect(store.version).toBe(2);
    expect(store.device).toEqual({ soundEnabled: false, introSeen: false });
    expect(store.profiles).toHaveLength(1);
    expect(store.profiles[0].name).toBeNull();
    expect(store.activeProfileId).toBe(store.profiles[0].id);
    expect(needsExistingName(store)).toBe(true);
    expect(shouldShowProfilePicker(store)).toBe(false);
  });

  it("falls back to a fresh store for invalid input", () => {
    for (const value of [null, "kaputt", 42, [], {}, { profiles: [] }]) {
      const store = normalizeStore(value, NOW);
      expect(store.profiles).toHaveLength(1);
    }
  });

  it("drops invalid and duplicate profiles and caps at the limit", () => {
    const raw = {
      device: { soundEnabled: true, introSeen: true },
      activeProfileId: "x",
      profiles: [
        { id: "a", name: "Lena", avatar: "🐧", solvedDays: [1] },
        { id: "a", name: "Kopie" },
        { name: "ohne id" },
        "kaputt",
        ...Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, name: `P${i}` }))
      ]
    };
    const store = normalizeStore(raw, NOW);

    expect(store.profiles).toHaveLength(MAX_PROFILES);
    expect(store.profiles[0].solvedDays).toEqual([1]);
    expect(store.activeProfileId).toBe("a");
    expect(store.device).toEqual({ soundEnabled: true, introSeen: true });
  });

  it("keeps a valid active profile id", () => {
    const store = familyStore();
    const reloaded = normalizeStore(JSON.parse(JSON.stringify(store)), NOW);
    expect(reloaded).toEqual(store);
  });

  it("repairs missing or duplicate names in family mode", () => {
    const store = normalizeStore(
      {
        profiles: [
          { id: "a", name: null },
          { id: "b", name: "Tom" },
          { id: "c", name: "tom" }
        ]
      },
      NOW
    );
    const names = store.profiles.map((profile) => profile.name);
    expect(names).toEqual(["Profil 1", "Tom", "Profil 3"]);
  });

  it("replaces unknown avatars", () => {
    const store = normalizeStore({ profiles: [{ id: "a", avatar: "💩" }] }, NOW);
    expect(store.profiles[0].avatar).toBe(DEFAULT_AVATAR);
  });
});

describe("migration from v1", () => {
  it("keeps progress and moves settings to the device", () => {
    const store = migrateV1(
      {
        version: 1,
        season: 2026,
        solvedDays: [1, 2, 3],
        gridSeed: 1234,
        soundEnabled: true,
        introSeen: true,
        seasonPromptDismissedYear: null
      },
      NOW
    );

    expect(store.version).toBe(2);
    expect(store.device).toEqual({ soundEnabled: true, introSeen: true });
    expect(store.profiles).toHaveLength(1);

    const profile = store.profiles[0];
    expect(profile.name).toBeNull();
    expect(profile.solvedDays).toEqual([1, 2, 3]);
    expect(profile.gridSeed).toBe(1234);
    expect(profile.season).toBe(2026);
    expect(profile).not.toHaveProperty("soundEnabled");
    expect(store.activeProfileId).toBe(profile.id);
  });

  it("produces a valid store for corrupt legacy data", () => {
    const store = migrateV1("kaputt", NOW);
    expect(store.profiles[0].solvedDays).toEqual([]);
    expect(store.device.introSeen).toBe(false);
  });
});

describe("adding profiles", () => {
  it("names the default profile when the first extra profile is added", () => {
    const base = updateActiveProfile(createStore(NOW), (p) => solveDay(p, 1));
    const result = addProfile(base, {
      existingName: " Ich ",
      existingAvatar: "⭐",
      name: "Lena",
      avatar: "🐧"
    });

    expect(result.ok).toBe(true);
    const [existing, added] = result.store.profiles;
    expect(existing.name).toBe("Ich");
    expect(existing.avatar).toBe("⭐");
    expect(existing.solvedDays).toEqual([1]);
    expect(added.name).toBe("Lena");
    expect(added.avatar).toBe("🐧");
    expect(added.solvedDays).toEqual([]);
    expect(result.store.activeProfileId).toBe(added.id);
    expect(shouldShowProfilePicker(result.store)).toBe(true);
  });

  it("requires a valid name for the existing profile", () => {
    const result = addProfile(createStore(NOW), { existingName: "", name: "Lena" });
    expect(result.ok).toBe(false);
    expect(result.field).toBe("existingName");
  });

  it("rejects the same name for both profiles", () => {
    const result = addProfile(createStore(NOW), {
      existingName: "Lena",
      name: "LENA"
    });
    expect(result.ok).toBe(false);
    expect(result.field).toBe("name");
  });

  it("suggests an unused avatar when none is given", () => {
    const store = familyStore();
    const result = addProfile(store, { name: "Oma" });
    const used = store.profiles.map((profile) => profile.avatar);
    expect(used).not.toContain(result.profile.avatar);
    expect(AVATARS.map((a) => a.emoji)).toContain(result.profile.avatar);
  });

  it(`allows at most ${MAX_PROFILES} profiles`, () => {
    let store = familyStore();
    for (let i = store.profiles.length; i < MAX_PROFILES; i += 1) {
      store = addProfile(store, { name: `Kind ${i}` }).store;
    }
    expect(store.profiles).toHaveLength(MAX_PROFILES);

    const result = addProfile(store, { name: "Zu viel" });
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/höchstens 6/);
  });
});

describe("editing, deleting and switching", () => {
  it("renames and changes the avatar", () => {
    const store = familyStore();
    const tom = store.profiles[2];
    const result = updateProfile(store, tom.id, { name: "Tommy", avatar: "🦉" });
    expect(result.ok).toBe(true);
    expect(result.store.profiles[2]).toMatchObject({ name: "Tommy", avatar: "🦉" });
  });

  it("rejects a rename to an existing name", () => {
    const store = familyStore();
    const result = updateProfile(store, store.profiles[2].id, { name: "mama" });
    expect(result.ok).toBe(false);
    expect(result.field).toBe("name");
  });

  it("ignores invalid avatars on update", () => {
    const store = familyStore();
    const result = updateProfile(store, store.profiles[1].id, { avatar: "💩" });
    expect(result.store.profiles[1].avatar).toBe("🐧");
  });

  it("deletes a profile and falls back to the first one if it was active", () => {
    const store = familyStore();
    const tom = getActiveProfile(store);
    expect(tom.name).toBe("Tom");

    const result = deleteProfile(store, tom.id);
    expect(result.ok).toBe(true);
    expect(result.store.profiles.map((p) => p.name)).toEqual(["Mama", "Lena"]);
    expect(result.store.activeProfileId).toBe(result.store.profiles[0].id);
  });

  it("keeps the active profile when another one is deleted", () => {
    const store = familyStore();
    const result = deleteProfile(store, store.profiles[0].id);
    expect(getActiveProfile(result.store).name).toBe("Tom");
  });

  it("never deletes the last profile", () => {
    let store = familyStore();
    store = deleteProfile(store, store.profiles[0].id).store;
    store = deleteProfile(store, store.profiles[0].id).store;
    expect(canDeleteProfile(store)).toBe(false);

    const result = deleteProfile(store, store.profiles[0].id);
    expect(result.ok).toBe(false);
    expect(store.profiles).toHaveLength(1);
    expect(store.profiles[0].name).toBe("Tom");
  });

  it("switches profiles and keeps progress separate", () => {
    let store = familyStore();
    store = updateActiveProfile(store, (p) => solveDay(p, 1));
    const lena = store.profiles[1];
    store = switchProfile(store, lena.id).store;

    expect(getActiveProfile(store).name).toBe("Lena");
    expect(getActiveProfile(store).solvedDays).toEqual([]);
    expect(store.profiles[2].solvedDays).toEqual([1]);
  });

  it("rejects switching to an unknown profile", () => {
    expect(switchProfile(familyStore(), "nope").ok).toBe(false);
  });

  it("updates device settings independently of profiles", () => {
    const store = updateDevice(familyStore(), { soundEnabled: true });
    expect(store.device.soundEnabled).toBe(true);
    expect(store.profiles).toHaveLength(3);
  });
});
