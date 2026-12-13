import { TOTAL_DAYS } from "./progress.js";

export const STORE_VERSION = 2;
export const MAX_PROFILES = 6;
export const NAME_MAX_LENGTH = 20;
export const DEFAULT_EXISTING_NAME = "Ich";

export const AVATARS = [
  { emoji: "🦌", label: "Rentier" },
  { emoji: "⛄", label: "Schneemann" },
  { emoji: "🎅", label: "Weihnachtsmann" },
  { emoji: "🧝", label: "Wichtel" },
  { emoji: "🐧", label: "Pinguin" },
  { emoji: "🦊", label: "Fuchs" },
  { emoji: "🦉", label: "Eule" },
  { emoji: "🐻", label: "Bär" },
  { emoji: "⭐", label: "Stern" },
  { emoji: "🎁", label: "Geschenk" },
  { emoji: "🔔", label: "Glocke" },
  { emoji: "🍪", label: "Plätzchen" }
];

export const DEFAULT_AVATAR = AVATARS[0].emoji;

const AVATAR_SET = new Set(AVATARS.map((avatar) => avatar.emoji));

function randomSeed() {
  return Math.floor(Math.random() * 0xffffffff);
}

export function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `p-${Date.now().toString(36)}-${randomSeed().toString(36)}`;
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/* ---------- Progress (per profile) ---------- */

function normalizeDays(value) {
  if (!Array.isArray(value)) return [];
  const unique = new Set(
    value
      .map((day) => Number(day))
      .filter((day) => Number.isInteger(day) && day >= 1 && day <= TOTAL_DAYS)
  );
  return [...unique].sort((a, b) => a - b);
}

export function createProgress(now = new Date()) {
  return {
    season: now.getFullYear(),
    solvedDays: [],
    gridSeed: randomSeed(),
    seasonPromptDismissedYear: null
  };
}

export function normalizeProgress(raw, now = new Date()) {
  const fallback = createProgress(now);
  if (!isPlainObject(raw)) return fallback;

  return {
    season: Number.isInteger(raw.season) ? raw.season : fallback.season,
    solvedDays: normalizeDays(raw.solvedDays),
    gridSeed: Number.isInteger(raw.gridSeed)
      ? raw.gridSeed >>> 0
      : fallback.gridSeed,
    seasonPromptDismissedYear: Number.isInteger(raw.seasonPromptDismissedYear)
      ? raw.seasonPromptDismissedYear
      : null
  };
}

function freshSeason(profile, now) {
  return {
    ...profile,
    season: now.getFullYear(),
    solvedDays: [],
    gridSeed: randomSeed(),
    seasonPromptDismissedYear: null
  };
}

export function resetProgress(profile, now = new Date()) {
  return freshSeason(profile, now);
}

export function startNewSeason(profile, now = new Date()) {
  return freshSeason(profile, now);
}

/* ---------- Names and avatars ---------- */

export function cleanName(value) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

function nameLength(name) {
  return [...name].length;
}

function nameKey(name) {
  return name.toLocaleLowerCase("de-DE");
}

export function isValidAvatar(value) {
  return AVATAR_SET.has(value);
}

/**
 * Validates a profile name against the other profiles on this device.
 * `excludeId` skips the profile that is being renamed.
 */
export function validateName(value, profiles = [], excludeId = null) {
  const name = cleanName(value);

  if (name.length === 0) {
    return { ok: false, error: "Bitte gib einen Namen ein." };
  }

  if (nameLength(name) > NAME_MAX_LENGTH) {
    return {
      ok: false,
      error: `Der Name darf höchstens ${NAME_MAX_LENGTH} Zeichen lang sein.`
    };
  }

  const taken = profiles.some(
    (profile) =>
      profile.id !== excludeId &&
      profile.name !== null &&
      nameKey(profile.name) === nameKey(name)
  );

  if (taken) {
    return { ok: false, error: "Diesen Namen gibt es auf diesem Gerät schon." };
  }

  return { ok: true, value: name };
}

export function suggestAvatar(profiles = []) {
  const used = new Set(profiles.map((profile) => profile.avatar));
  return AVATARS.find((avatar) => !used.has(avatar.emoji))?.emoji ?? DEFAULT_AVATAR;
}

/* ---------- Profiles ---------- */

export function createProfile(
  { name = null, avatar = DEFAULT_AVATAR, id = createId() } = {},
  now = new Date()
) {
  return {
    id,
    name,
    avatar: isValidAvatar(avatar) ? avatar : DEFAULT_AVATAR,
    ...createProgress(now)
  };
}

function normalizeProfile(raw, now) {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.id !== "string" || raw.id.length === 0) return null;

  const name = cleanName(raw.name);
  const validName =
    typeof raw.name === "string" &&
    name.length > 0 &&
    nameLength(name) <= NAME_MAX_LENGTH;

  return {
    id: raw.id,
    name: validName ? name : null,
    avatar: isValidAvatar(raw.avatar) ? raw.avatar : DEFAULT_AVATAR,
    ...normalizeProgress(raw, now)
  };
}

/**
 * With two or more profiles every profile needs a unique, visible name.
 * Unnamed or duplicate names (only possible with corrupt data) get a
 * neutral replacement such as "Profil 2".
 */
function ensureNames(profiles) {
  if (profiles.length < 2) return profiles;

  const seen = new Set();
  return profiles.map((profile, index) => {
    let name = profile.name;

    if (name === null || seen.has(nameKey(name))) {
      let counter = index + 1;
      name = `Profil ${counter}`;
      while (
        seen.has(nameKey(name)) ||
        profiles.some((other) => other.name && nameKey(other.name) === nameKey(name))
      ) {
        counter += 1;
        name = `Profil ${counter}`;
      }
    }

    seen.add(nameKey(name));
    return name === profile.name ? profile : { ...profile, name };
  });
}

/* ---------- Store ---------- */

export function createDevice() {
  return { soundEnabled: false, introSeen: false };
}

function normalizeDevice(raw) {
  if (!isPlainObject(raw)) return createDevice();
  return {
    soundEnabled: raw.soundEnabled === true,
    introSeen: raw.introSeen === true
  };
}

function buildStore(device, profiles, activeProfileId) {
  const active = profiles.some((profile) => profile.id === activeProfileId)
    ? activeProfileId
    : profiles[0].id;

  return {
    version: STORE_VERSION,
    device,
    activeProfileId: active,
    profiles
  };
}

export function createStore(now = new Date()) {
  const profile = createProfile({}, now);
  return buildStore(createDevice(), [profile], profile.id);
}

export function normalizeStore(raw, now = new Date()) {
  if (!isPlainObject(raw) || !Array.isArray(raw.profiles)) {
    return createStore(now);
  }

  const ids = new Set();
  const profiles = [];

  for (const entry of raw.profiles) {
    const profile = normalizeProfile(entry, now);
    if (!profile || ids.has(profile.id)) continue;
    ids.add(profile.id);
    profiles.push(profile);
    if (profiles.length === MAX_PROFILES) break;
  }

  if (profiles.length === 0) return createStore(now);

  return buildStore(
    normalizeDevice(raw.device),
    ensureNames(profiles),
    raw.activeProfileId
  );
}

/**
 * Converts the single-state format of Epic 1/2 (`advent-calendar-state-v1`)
 * into the profile store. Progress becomes the unnamed default profile,
 * sound and intro move to the device level.
 */
export function migrateV1(raw, now = new Date()) {
  const legacy = isPlainObject(raw) ? raw : {};
  const profile = {
    id: createId(),
    name: null,
    avatar: DEFAULT_AVATAR,
    ...normalizeProgress(legacy, now)
  };

  return buildStore(normalizeDevice(legacy), [profile], profile.id);
}

/* ---------- Queries ---------- */

export function getActiveProfile(store) {
  return (
    store.profiles.find((profile) => profile.id === store.activeProfileId) ??
    store.profiles[0]
  );
}

export function getProfile(store, id) {
  return store.profiles.find((profile) => profile.id === id) ?? null;
}

export function canAddProfile(store) {
  return store.profiles.length < MAX_PROFILES;
}

export function canDeleteProfile(store) {
  return store.profiles.length > 1;
}

/** True while only the invisible default profile exists. */
export function needsExistingName(store) {
  return store.profiles.length === 1 && store.profiles[0].name === null;
}

export function shouldShowProfilePicker(store) {
  return store.profiles.length >= 2;
}

/* ---------- Commands (pure, return a new store) ---------- */

function fail(field, error) {
  return { ok: false, field, error };
}

/**
 * Adds a profile and makes it active. When only the unnamed default profile
 * exists, `existingName` (and optionally `existingAvatar`) names it in the
 * same step, so that both profiles become visible at once.
 */
export function addProfile(
  store,
  { name, avatar, existingName, existingAvatar } = {},
  now = new Date()
) {
  if (!canAddProfile(store)) {
    return fail(
      "form",
      `Es sind höchstens ${MAX_PROFILES} Profile auf einem Gerät möglich.`
    );
  }

  let profiles = store.profiles;

  if (needsExistingName(store)) {
    const existing = validateName(existingName, []);
    if (!existing.ok) return fail("existingName", existing.error);

    const current = profiles[0];
    profiles = [
      {
        ...current,
        name: existing.value,
        avatar: isValidAvatar(existingAvatar) ? existingAvatar : current.avatar
      }
    ];
  }

  const checked = validateName(name, profiles);
  if (!checked.ok) return fail("name", checked.error);

  const profile = createProfile(
    {
      name: checked.value,
      avatar: isValidAvatar(avatar) ? avatar : suggestAvatar(profiles)
    },
    now
  );

  return {
    ok: true,
    profile,
    store: buildStore(store.device, [...profiles, profile], profile.id)
  };
}

export function updateProfile(store, id, { name, avatar } = {}) {
  const profile = getProfile(store, id);
  if (!profile) return fail("form", "Dieses Profil gibt es nicht mehr.");

  let nextName = profile.name;
  if (name !== undefined) {
    const checked = validateName(name, store.profiles, id);
    if (!checked.ok) return fail("name", checked.error);
    nextName = checked.value;
  }

  const nextAvatar =
    avatar !== undefined && isValidAvatar(avatar) ? avatar : profile.avatar;

  const updated = { ...profile, name: nextName, avatar: nextAvatar };

  return {
    ok: true,
    profile: updated,
    store: {
      ...store,
      profiles: store.profiles.map((entry) => (entry.id === id ? updated : entry))
    }
  };
}

export function deleteProfile(store, id) {
  if (!getProfile(store, id)) {
    return fail("form", "Dieses Profil gibt es nicht mehr.");
  }

  if (!canDeleteProfile(store)) {
    return fail("form", "Das letzte Profil kann nicht gelöscht werden.");
  }

  const profiles = store.profiles.filter((profile) => profile.id !== id);
  const activeProfileId =
    store.activeProfileId === id ? profiles[0].id : store.activeProfileId;

  return { ok: true, store: buildStore(store.device, profiles, activeProfileId) };
}

export function switchProfile(store, id) {
  if (!getProfile(store, id)) {
    return fail("form", "Dieses Profil gibt es nicht mehr.");
  }
  return { ok: true, store: { ...store, activeProfileId: id } };
}

/** Applies `update(profile) => profile` to the active profile. */
export function updateActiveProfile(store, update) {
  const active = getActiveProfile(store);
  return {
    ...store,
    profiles: store.profiles.map((profile) =>
      profile.id === active.id ? update(profile) : profile
    )
  };
}

export function updateDevice(store, patch) {
  return { ...store, device: { ...store.device, ...patch } };
}
