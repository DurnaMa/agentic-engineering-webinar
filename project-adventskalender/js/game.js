import { loadStore, readStore, saveStore } from "./storage.js";
import { buildGrid } from "./logic/grid.js";
import {
  getDateHint,
  getDateUnlockedDays,
  isDevOverride
} from "./logic/dateLock.js";
import {
  TOTAL_DAYS,
  getNextPlayableDay,
  getTileState,
  getSolvedCount,
  getProgressPercent,
  isSolved,
  solveDay
} from "./logic/progress.js";
import {
  addProfile as addProfileToStore,
  canAddProfile,
  canDeleteProfile,
  deleteProfile as deleteProfileFromStore,
  getActiveProfile,
  needsExistingName,
  resetProgress,
  shouldShowProfilePicker,
  startNewSeason,
  suggestAvatar,
  switchProfile as switchProfileInStore,
  updateActiveProfile,
  updateDevice,
  updateProfile as updateProfileInStore
} from "./logic/profiles.js";
import { getTask } from "./data.js";

export function createGame(now = new Date(), storage = undefined) {
  let store = loadStore(now, storage);
  let grid = buildGrid(getActiveProfile(store).gridSeed);
  // Each tab keeps its own active profile, even if another tab switches.
  let activeId = store.activeProfileId;

  /** Progress of the active profile; all progress logic runs on it. */
  function getState() {
    return getActiveProfile(store);
  }

  function setStore(next) {
    const previous = getActiveProfile(store);
    store = next;
    const active = getActiveProfile(store);
    activeId = active.id;
    if (active.id !== previous.id || active.gridSeed !== previous.gridSeed) {
      grid = buildGrid(active.gridSeed);
    }
  }

  /**
   * Picks up changes another tab has saved, so that a write never
   * overwrites profiles or progress it does not know about.
   */
  function sync() {
    const fresh = readStore(new Date(), storage);
    if (!fresh) return;
    const keepActive = fresh.profiles.some((profile) => profile.id === activeId);
    setStore(keepActive ? { ...fresh, activeProfileId: activeId } : fresh);
  }

  function commit(next) {
    setStore(next);
    saveStore(store, storage);
  }

  function updateActive(update) {
    sync();
    commit(updateActiveProfile(store, update));
  }

  function run(command) {
    sync();
    const result = command(store);
    if (result.ok) commit(result.store);
    return result;
  }

  function getGrid() {
    return grid;
  }

  function isDevMode() {
    return (
      typeof window !== "undefined" && isDevOverride(window.location.search)
    );
  }

  function getUnlocked() {
    return getDateUnlockedDays(getState(), new Date(), isDevMode());
  }

  function getDateHintText() {
    return getDateHint(getState(), new Date(), isDevMode());
  }

  function getNextDay() {
    return getNextPlayableDay(getState(), getUnlocked());
  }

  function getDayState(day) {
    return getTileState(getState(), day, getUnlocked());
  }

  function openDay(day) {
    const status = getDayState(day);
    const task = getTask(day);

    if (status === "waiting") {
      return { status, task, requiredDay: getNextDay() };
    }

    return { status, task };
  }

  function completeDay(day) {
    sync();
    if (getDayState(day) !== "available") return false;
    updateActive((profile) => solveDay(profile, day));
    return true;
  }

  function reset() {
    updateActive((profile) => resetProgress(profile, new Date()));
  }

  function startSeason() {
    updateActive((profile) => startNewSeason(profile, new Date()));
  }

  function shouldPromptNewSeason(date = new Date()) {
    const profile = getState();
    return (
      profile.season < date.getFullYear() &&
      profile.seasonPromptDismissedYear !== date.getFullYear()
    );
  }

  function dismissSeasonPrompt(year) {
    updateActive((profile) => ({ ...profile, seasonPromptDismissedYear: year }));
  }

  function getDevice() {
    return store.device;
  }

  function markIntroSeen() {
    sync();
    commit(updateDevice(store, { introSeen: true }));
  }

  function setSoundEnabled(enabled) {
    sync();
    commit(updateDevice(store, { soundEnabled: enabled }));
  }

  return {
    getState,
    getDevice,
    getGrid,
    getUnlocked,
    getDateHint: getDateHintText,
    getNextDay,
    getDayState,
    openDay,
    completeDay,
    reset,
    startSeason,
    shouldPromptNewSeason,
    dismissSeasonPrompt,
    markIntroSeen,
    setSoundEnabled,
    isSolved: (day) => isSolved(getState(), day),
    isComplete: () => getState().solvedDays.length === TOTAL_DAYS,
    getSolvedCount: () => getSolvedCount(getState()),
    getProgressPercent: () => getProgressPercent(getState()),

    // Profiles
    getProfiles: () => store.profiles,
    getActiveProfile: () => getActiveProfile(store),
    isFamilyMode: () => shouldShowProfilePicker(store),
    needsExistingName: () => needsExistingName(store),
    canAddProfile: () => canAddProfile(store),
    canDeleteProfile: () => canDeleteProfile(store),
    suggestAvatar: () => suggestAvatar(store.profiles),
    getProfileSolvedCount: (profile) => getSolvedCount(profile),
    addProfile: (input) => run((current) => addProfileToStore(current, input, new Date())),
    updateProfile: (id, patch) => run((current) => updateProfileInStore(current, id, patch)),
    deleteProfile: (id) => run((current) => deleteProfileFromStore(current, id)),
    switchProfile: (id) => run((current) => switchProfileInStore(current, id)),

    /** Re-reads the store after another tab changed it. */
    refresh: sync
  };
}
