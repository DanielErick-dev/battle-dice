// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { CHARACTER_IDS } from "@/features/characters";
import { LOOKS, lookOf } from "@/features/characters/looks";
import { MAX_STAINS } from "@/features/characters/looks/dye";
import { preferences } from "@/features/settings/preferences";
import { countMatch, formatMastery, masteryOf, parseMastery, progressOf, wearLook, wornLook } from "./wardrobe";

const [BLOOD, AURORA] = LOOKS.zarek.map(({ id }) => id) as [string, string];
const openOnes = (mastery: { played: number; won: number }) =>
  progressOf("zarek", mastery).flatMap(({ look, open }) => (open ? [look.id] : []));

describe("wardrobe", () => {
  beforeEach(() => {
    for (const kept of [preferences.looks, preferences.localMastery, preferences.onlineMastery]) kept.set("");
  });

  it("gives every character two outfits with ids the server takes, that change something", () => {
    for (const id of CHARACTER_IDS) {
      const looks = LOOKS[id];
      expect(new Set(looks.map((look) => look.id)).size).toBe(2);
      for (const look of looks) {
        expect(look.id).toMatch(/^[a-z][a-zA-Z]{1,19}$/);
        expect(look.stains?.length).toBeGreaterThan(0);
        expect(look.stains?.length).toBeLessThanOrEqual(MAX_STAINS);
      }
    }
  });

  it("hands the same object over each time, and nothing for an unknown outfit", () => {
    expect(lookOf("zarek", BLOOD)).toBe(lookOf("zarek", BLOOD));
    expect(lookOf("zarek", "nope")).toBeNull();
    expect(lookOf("zarek", null)).toBeNull();
    expect(lookOf("seraphiel", "dawn", true)).not.toBe(lookOf("seraphiel", "dawn"));
  });

  it("opens the first outfit by playing and the second by winning", () => {
    expect(openOnes({ played: 1, won: 1 })).toEqual([]);
    expect(openOnes({ played: 2, won: 0 })).toEqual([BLOOD]);
    expect(openOnes({ played: 5, won: 3 })).toEqual([BLOOD, AURORA]);
  });

  it("keeps the count as text, and adds both books up", () => {
    const book = { zarek: { played: 4, won: 1 }, morwen: { played: 2, won: 0 } };
    expect(parseMastery(formatMastery(book))).toEqual(book);
    expect(parseMastery("nope:1/1,zarek:x/2,,")).toEqual({});
    expect(masteryOf("zarek", book, { zarek: { played: 1, won: 1 } })).toEqual({ played: 5, won: 2 });
  });

  it("tells once which outfits a match opened, counting both seats of one character", () => {
    expect(countMatch([{ character: "zarek", won: true }])).toEqual([]);
    const opened = countMatch([
      { character: "zarek", won: true },
      { character: "zarek", won: false },
    ]);
    expect(opened.map(({ look }) => look.id)).toEqual([BLOOD]);
    expect(countMatch([{ character: "zarek", won: true }]).map(({ look }) => look.id)).toEqual([AURORA]);
    expect(countMatch([{ character: "zarek", won: true }])).toEqual([]);
  });

  it("wears only what is open", () => {
    wearLook("zarek", BLOOD);
    expect(wornLook("zarek")).toBeNull();
    preferences.onlineMastery.set("zarek:2/0");
    expect(wornLook("zarek")).toBe(BLOOD);
    wearLook("morwen", "jade");
    wearLook("zarek", null);
    expect(preferences.looks.get()).toBe("morwen:jade");
  });
});
