import { loadStore, saveStore } from "./storage.js";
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

export function createGame(now = new Date()) {
  let store = loadStore(now);
  let grid = buildGrid(getActiveProfile(store).gridSeed);

  /** Progress of the active profile; all progress logic runs on it. */
  function getState() {
    return getActiveProfile(store);
  }

  function commit(next) {
    const previousActive = getActiveProfile(store);
    store = next;
    const active = getActiveProfile(store);
    if (
      active.id !== previousActive.id ||
      active.gridSeed !== previousActive.gridSeed
    ) {
      grid = buildGrid(active.gridSeed);
    }
    saveStore(store);
  }

  function updateActive(update) {
    commit(updateActiveProfile(store, update));
  }

  function applyResult(result) {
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
    commit(updateDevice(store, { introSeen: true }));
  }

  function setSoundEnabled(enabled) {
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
    addProfile: (input) => applyResult(addProfileToStore(store, input, new Date())),
    updateProfile: (id, patch) => applyResult(updateProfileInStore(store, id, patch)),
    deleteProfile: (id) => applyResult(deleteProfileFromStore(store, id)),
    switchProfile: (id) => applyResult(switchProfileInStore(store, id))
  };
}
