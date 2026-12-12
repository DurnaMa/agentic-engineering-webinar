const UMLAUTS = {
  ä: "ae",
  ö: "oe",
  ü: "ue",
  ß: "ss"
};

/**
 * Normalizes a free-text answer for comparison:
 * lowercase, umlauts transliterated, other diacritics removed,
 * punctuation and symbols turned into spaces, whitespace collapsed.
 */
export function normalizeAnswer(value) {
  return String(value)
    .toLowerCase()
    .replace(/[äöüß]/g, (char) => UMLAUTS[char])
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
