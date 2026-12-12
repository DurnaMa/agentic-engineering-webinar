import { describe, expect, it } from "vitest";
import {
  TOTAL_DAYS,
  getNextPlayableDay,
  getProgressPercent,
  getSolvedCount,
  getTileState,
  isComplete,
  solveDay
} from "../js/logic/progress.js";

const allDays = new Set(
  Array.from({ length: TOTAL_DAYS }, (_, index) => index + 1)
);
const stateWith = (solvedDays = []) => ({ solvedDays });

describe("progress", () => {
  it("starts with day 1 playable", () => {
    const state = stateWith();
    expect(getNextPlayableDay(state, allDays)).toBe(1);
    expect(getTileState(state, 1, allDays)).toBe("available");
    expect(getTileState(state, 2, allDays)).toBe("waiting");
  });

  it("advances only after the previous day is solved", () => {
    const state = solveDay(stateWith(), 1);
    expect(getNextPlayableDay(state, allDays)).toBe(2);
    expect(getTileState(state, 1, allDays)).toBe("solved");
    expect(getTileState(state, 2, allDays)).toBe("available");
  });

  it("does not skip a gap", () => {
    const state = stateWith([2]);
    expect(getNextPlayableDay(state, allDays)).toBe(1);
    expect(getTileState(state, 2, allDays)).toBe("solved");
    expect(getTileState(state, 1, allDays)).toBe("available");
  });

  it("locks everything when the first unsolved day is date-locked", () => {
    const state = stateWith();
    const onlyDay2 = new Set([2]);
    expect(getNextPlayableDay(state, onlyDay2)).toBeNull();
    expect(getTileState(state, 2, onlyDay2)).toBe("waiting");
  });

  it("reports progress", () => {
    const state = stateWith([1, 2, 3]);
    expect(getSolvedCount(state)).toBe(3);
    expect(getProgressPercent(state)).toBe(13);
    expect(isComplete(state)).toBe(false);
  });

  it("completes after all days", () => {
    const state = stateWith(
      Array.from({ length: TOTAL_DAYS }, (_, index) => index + 1)
    );
    expect(isComplete(state)).toBe(true);
    expect(getProgressPercent(state)).toBe(100);
    expect(getNextPlayableDay(state, allDays)).toBeNull();
  });

  it("does not add a day twice", () => {
    const state = solveDay(solveDay(stateWith(), 1), 1);
    expect(state.solvedDays).toEqual([1]);
  });
});
