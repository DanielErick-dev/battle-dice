import { describe, expect, it } from "vitest";
import { SEA } from "./layout";
import { seaAt, swimAt } from "./parting";

describe("the sea round Auric", () => {
  it("stands closed until he parts it, and stays open", () => {
    expect(seaAt(3, null).gap).toBe(0);
    expect(seaAt(3, 0).gap).toBeCloseTo(0);
    expect(seaAt(3, 2).gap).toBeGreaterThan(0.6);
    expect(seaAt(90, 87).gap).toBeGreaterThan(0.6);
  });

  it("leaps once, as his arms go up", () => {
    expect(seaAt(0, 2.2).swell).toBeGreaterThan(0.2);
    expect(seaAt(0, 12).swell).toBeLessThan(0.05);
  });
});

describe("its fish", () => {
  const fish = { depth: 0.6, speed: 0.3, offset: 0.4 };

  it("keep inside the sea, gone at its far ends", () => {
    for (let t = 0; t < 40; t += 0.1) {
      const { angle, shown } = swimAt(fish, t, 0.66);
      expect(Math.abs(angle)).toBeLessThanOrEqual(SEA.round);
      if (Math.abs(angle) > SEA.round - 0.01) expect(shown).toBeLessThan(0.05);
    }
  });

  it("leap over the gap and land where they left", () => {
    const heights = Array.from({ length: 400 }, (_, step) => swimAt(fish, step * 0.05, 0.66));
    const middle = heights.filter(({ angle }) => Math.abs(angle) < 0.05);
    const inside = heights.filter(({ angle }) => Math.abs(angle) > 0.7);
    expect(Math.min(...middle.map(({ y }) => y))).toBeGreaterThan(Math.max(...inside.map(({ y }) => y)));
  });
});
