import { describe, expect, it } from "vitest";
import { normalizeAnswer } from "../js/logic/normalize.js";

describe("normalizeAnswer", () => {
  it("ignores case, whitespace and punctuation", () => {
    expect(normalizeAnswer("  Mistelzweig! ")).toBe("mistelzweig");
    expect(normalizeAnswer("MISTELZWEIG")).toBe("mistelzweig");
    expect(normalizeAnswer("Stille   Nacht")).toBe("stille nacht");
    expect(normalizeAnswer("Stille-Nacht")).toBe("stille nacht");
  });

  it("transliterates umlauts and sharp s", () => {
    expect(normalizeAnswer("Äpfel")).toBe("aepfel");
    expect(normalizeAnswer("Straße")).toBe("strasse");
    expect(normalizeAnswer("Müsli")).toBe("muesli");
  });

  it("removes other diacritics", () => {
    expect(normalizeAnswer("Éclair")).toBe("eclair");
  });

  it("handles empty input", () => {
    expect(normalizeAnswer("")).toBe("");
    expect(normalizeAnswer("!!!")).toBe("");
  });
});
