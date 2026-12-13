import { describe, expect, it } from "vitest";
import { createGame } from "../js/game.js";

const NOW = new Date("2026-12-24T12:00:00");

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key)
  };
}

describe("game with several tabs", () => {
  it("does not lose a profile created in another tab", () => {
    const storage = memoryStorage();
    const tabA = createGame(NOW, storage);
    tabA.markIntroSeen();
    const tabB = createGame(NOW, storage);

    tabA.addProfile({ existingName: "Mama", name: "Lena" });
    // Tab B still shows the old state and solves a door for its profile.
    tabB.completeDay(1);

    const reloaded = createGame(NOW, storage);
    const names = reloaded.getProfiles().map((profile) => profile.name);
    expect(names).toEqual(["Mama", "Lena"]);
    expect(reloaded.getProfiles()[0].solvedDays).toEqual([1]);
  });

  it("keeps each tab on its own active profile", () => {
    const storage = memoryStorage();
    const tabA = createGame(NOW, storage);
    tabA.addProfile({ existingName: "Mama", name: "Lena" });
    const tabB = createGame(NOW, storage);
    const mama = tabB.getProfiles()[0];

    tabB.switchProfile(mama.id);
    tabA.completeDay(1);

    const lena = createGame(NOW, storage)
      .getProfiles()
      .find((profile) => profile.name === "Lena");
    expect(tabA.getActiveProfile().name).toBe("Lena");
    expect(lena.solvedDays).toEqual([1]);
  });

  it("falls back to another profile if the active one was deleted elsewhere", () => {
    const storage = memoryStorage();
    const tabA = createGame(NOW, storage);
    tabA.addProfile({ existingName: "Mama", name: "Lena" });
    const tabB = createGame(NOW, storage);

    tabB.deleteProfile(tabA.getActiveProfile().id);
    tabA.refresh();

    expect(tabA.getActiveProfile().name).toBe("Mama");
    expect(tabA.getProfiles()).toHaveLength(1);
  });
});
