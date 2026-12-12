import { loadState, saveState, resetProgress, startNewSeason } from "./storage.js";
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
import { getTask } from "./data.js";

export function createGame(now = new Date()) {
  let state = loadState(now);
  let grid = buildGrid(state.gridSeed);

  function getState() {
    return state;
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
    return getDateUnlockedDays(state, new Date(), isDevMode());
  }

  function getDateHintText() {
    return getDateHint(state, new Date(), isDevMode());
  }

  function getNextDay() {
    return getNextPlayableDay(state, getUnlocked());
  }

  function getDayState(day) {
    return getTileState(state, day, getUnlocked());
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
    state = solveDay(state, day);
    saveState(state);
    return true;
  }

  function reset() {
    state = resetProgress(state, new Date());
    grid = buildGrid(state.gridSeed);
    saveState(state);
  }

  function startSeason() {
    state = startNewSeason(state, new Date());
    grid = buildGrid(state.gridSeed);
    saveState(state);
  }

  function shouldPromptNewSeason(now = new Date()) {
    return (
      state.season < now.getFullYear() &&
      state.seasonPromptDismissedYear !== now.getFullYear()
    );
  }

  function dismissSeasonPrompt(year) {
    state = { ...state, seasonPromptDismissedYear: year };
    saveState(state);
  }

  function markIntroSeen() {
    state = { ...state, introSeen: true };
    saveState(state);
  }

  function setSoundEnabled(enabled) {
    state = { ...state, soundEnabled: enabled };
    saveState(state);
  }

  return {
    getState,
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
    isSolved: (day) => isSolved(state, day),
    isComplete: () => state.solvedDays.length === TOTAL_DAYS,
    getSolvedCount: () => getSolvedCount(state),
    getProgressPercent: () => getProgressPercent(state)
  };
}
