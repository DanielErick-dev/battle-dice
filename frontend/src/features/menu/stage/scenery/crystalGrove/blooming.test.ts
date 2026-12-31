import { describe, expect, it } from "vitest";
import { flashAt, flitAt, frozenAt, openAt, RING_SECONDS } from "./blooming";
import { lotuses } from "./layout";

describe("the lake in flower", () => {
  it("is all buds until her wand moves", () => {
    expect(openAt(5, null, 0.3)).toBe(0);
    expect(frozenAt(null)).toBe(0);
    expect(flashAt(null)).toBe(0);
  });

  it("opens the lotuses one after another, all of them in the end", () => {
    const early = openAt(0, 1.2, 0.1);
    expect(early).toBeGreaterThan(0.9);
    expect(openAt(0, 1.2, 0.8)).toBeCloseTo(0);
    for (const { turn } of lotuses(16)) expect(openAt(9, 9, turn)).toBeGreaterThan(0.9);
  });

  it("has the snowflake whole as the ring closes, and flashes then", () => {
    expect(frozenAt(RING_SECONDS)).toBe(1);
    expect(flashAt(RING_SECONDS - 0.01)).toBe(0);
    expect(flashAt(RING_SECONDS)).toBe(1);
    expect(flashAt(RING_SECONDS + 4)).toBeLessThan(0.01);
  });
});

describe("where the lotuses lie", () => {
  it("is on the dais, away from her feet, bigger behind her than in front", () => {
    const all = lotuses(16);
    for (const { x, z } of all) {
      expect(Math.hypot(x, z)).toBeLessThan(1.4);
      expect(Math.hypot(x, z)).toBeGreaterThan(0.9);
    }
    const size = (side: number) => Math.max(...all.filter(({ z }) => Math.sign(z) === side).map((lotus) => lotus.size));
    expect(size(-1)).toBeGreaterThan(size(1));
  });
});

describe("the butterflies", () => {
  it("rest on a lotus, then cross to the next without a jump", () => {
    let last = flitAt(0, 2);
    for (let t = 0.02; t < 20; t += 0.02) {
      const now = flitAt(t, 2);
      expect(Math.abs(now.stop + now.across - last.stop - last.across)).toBeLessThan(0.05);
      if (now.across === 0) expect(now.beating).toBe(0);
      last = now;
    }
  });
});
