import { describe, expect, it } from "vitest";
import { CHARACTER_IDS, CHARACTERS, DEFAULT_CHARACTER_ID } from "@/features/characters";
import { lockedUntil, openSeats } from "./unlocks";

describe("locked characters", () => {
  it("open at their level", () => {
    expect(lockedUntil("alva", 4)).toBe(5);
    expect(lockedUntil("alva", 5)).toBeNull();
    expect(lockedUntil("seraphiel", 9)).toBe(10);
    expect(lockedUntil("seraphiel", 10)).toBeNull();
  });

  it("are all open without the Organizador", () => {
    expect(CHARACTER_IDS.filter((id) => lockedUntil(id, null) !== null)).toEqual([]);
  });

  it("give their seat to the default character, who is never locked", () => {
    expect(openSeats(["seraphiel", "morwen", "alva"], 5)).toEqual([DEFAULT_CHARACTER_ID, "morwen", "alva"]);
    expect(lockedUntil(DEFAULT_CHARACTER_ID, 0)).toBeNull();
    expect(CHARACTERS[DEFAULT_CHARACTER_ID].playable).toBe(true);
  });
});
