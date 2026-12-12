import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createInitialState,
  normalizeState,
  resetProgress,
  startNewSeason
} from "../js/storage.js";

const at = (iso) => new Date(`${iso}T12:00:00`);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("storage state", () => {
  it("creates a valid initial state", () => {
    const state = createInitialState(at("2026-12-12"));

    expect(state.version).toBe(1);
    expect(state.season).toBe(2026);
    expect(state.solvedDays).toEqual([]);
    expect(state.soundEnabled).toBe(false);
    expect(state.introSeen).toBe(false);
    expect(state.seasonPromptDismissedYear).toBeNull();
    expect(Number.isInteger(state.gridSeed)).toBe(true);
  });

  it("normalizes corrupt state", () => {
    const state = normalizeState(
      {
        season: 2025,
        solvedDays: [3, 3, 99, "2", 1],
        gridSeed: 42,
        soundEnabled: true,
        introSeen: "false",
        seasonPromptDismissedYear: 2027
      },
      at("2026-12-12")
    );

    expect(state.season).toBe(2025);
    expect(state.solvedDays).toEqual([1, 2, 3]);
    expect(state.gridSeed).toBe(42);
    expect(state.soundEnabled).toBe(true);
    expect(state.introSeen).toBe(false);
    expect(state.seasonPromptDismissedYear).toBe(2027);
  });

  it("falls back for invalid input", () => {
    for (const value of [null, "kaputt", 42, [], {}]) {
      const state = normalizeState(value, at("2026-12-12"));
      expect(state.solvedDays).toEqual([]);
      expect(state.season).toBe(2026);
    }
  });

  it("resets progress but keeps settings", () => {
    vi.spyOn(Math, "random")
      .mockReturnValueOnce(0.1)
      .mockReturnValueOnce(0.2);

    const state = {
      ...createInitialState(at("2026-12-12")),
      solvedDays: [1, 2],
      soundEnabled: true,
      introSeen: true,
      seasonPromptDismissedYear: 2026
    };
    const reset = resetProgress(state, at("2027-01-01"));

    expect(reset.solvedDays).toEqual([]);
    expect(reset.season).toBe(2027);
    expect(reset.soundEnabled).toBe(true);
    expect(reset.introSeen).toBe(true);
    expect(reset.seasonPromptDismissedYear).toBeNull();
    expect(reset.gridSeed).not.toBe(state.gridSeed);
  });

  it("starts a new season", () => {
    const state = {
      ...createInitialState(at("2026-12-12")),
      solvedDays: [1, 2],
      soundEnabled: true
    };
    const fresh = startNewSeason(state, at("2027-12-01"));

    expect(fresh.solvedDays).toEqual([]);
    expect(fresh.season).toBe(2027);
    expect(fresh.soundEnabled).toBe(true);
    expect(fresh.seasonPromptDismissedYear).toBeNull();
  });
});
