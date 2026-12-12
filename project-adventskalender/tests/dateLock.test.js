import { describe, expect, it } from "vitest";
import {
  DATE_LOCK_ENABLED,
  getDateHint,
  getDateUnlockedDays
} from "../js/logic/dateLock.js";

const state = (season) => ({ season });
const days = (set) => [...set].sort((a, b) => a - b);
const at = (iso) => new Date(`${iso}T12:00:00`);
const range = (from, to) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);

describe("date gating", () => {
  it("is enabled by default", () => {
    expect(DATE_LOCK_ENABLED).toBe(true);
  });

  it("locks before December in the current season", () => {
    expect(days(getDateUnlockedDays(state(2026), at("2026-11-30")))).toEqual([]);
  });

  it("opens days up to today in December", () => {
    expect(days(getDateUnlockedDays(state(2026), at("2026-12-01")))).toEqual([1]);
    expect(days(getDateUnlockedDays(state(2026), at("2026-12-12")))).toEqual(
      range(1, 12)
    );
  });

  it("opens all days on December 24 and later", () => {
    expect(days(getDateUnlockedDays(state(2026), at("2026-12-24")))).toEqual(
      range(1, 24)
    );
    expect(days(getDateUnlockedDays(state(2026), at("2026-12-31")))).toEqual(
      range(1, 24)
    );
  });

  it("keeps an older season open", () => {
    expect(days(getDateUnlockedDays(state(2026), at("2027-01-15")))).toEqual(
      range(1, 24)
    );
    expect(days(getDateUnlockedDays(state(2026), at("2027-11-30")))).toEqual(
      range(1, 24)
    );
  });

  it("locks a future season", () => {
    expect(days(getDateUnlockedDays(state(2027), at("2026-12-12")))).toEqual([]);
  });

  it("opens everything with the dev override", () => {
    expect(
      days(getDateUnlockedDays(state(2026), at("2026-11-01"), true))
    ).toEqual(range(1, 24));
  });

  it("hints before December", () => {
    expect(getDateHint(state(2026), at("2026-11-30"))).toMatch(/1\. Dezember/);
    expect(getDateHint(state(2026), at("2026-12-12"))).toBe("");
  });

  it("hints in dev mode", () => {
    expect(getDateHint(state(2026), at("2026-11-30"), true)).toMatch(/Testmodus/);
  });

  it("hints for a future season", () => {
    expect(getDateHint(state(2027), at("2026-12-12"))).toMatch(/zukünftigen Saison/);
  });

  it("has no hint for an older season", () => {
    expect(getDateHint(state(2026), at("2027-01-15"))).toBe("");
  });
});
