import { describe, expect, it } from "vitest";
import { buildGrid, seededShuffle } from "../js/logic/grid.js";

describe("grid", () => {
  it("builds a 24-day grid with every day exactly once", () => {
    const grid = buildGrid(12345);
    expect(grid).toHaveLength(24);
    expect(
      [...new Set(grid.map((entry) => entry.day))].sort((a, b) => a - b)
    ).toEqual(Array.from({ length: 24 }, (_, index) => index + 1));
  });

  it("keeps day 24 in the big tile", () => {
    const grid = buildGrid(12345);
    expect(grid.find((entry) => entry.size === "big")?.day).toBe(24);
  });

  it("is deterministic for the same seed and different for another seed", () => {
    expect(buildGrid(12345)).toEqual(buildGrid(12345));
    expect(buildGrid(999).map((entry) => entry.day)).not.toEqual(
      buildGrid(12345).map((entry) => entry.day)
    );
  });

  it("shuffles deterministically", () => {
    const first = seededShuffle([1, 2, 3, 4, 5], 7);
    expect(first).toEqual(seededShuffle([1, 2, 3, 4, 5], 7));
    expect([...first].sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
