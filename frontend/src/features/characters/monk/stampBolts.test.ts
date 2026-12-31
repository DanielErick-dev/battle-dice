import { describe, expect, it } from "vitest";
import { boltAt, BOLTS, STORM_SECONDS } from "./stampBolts";

const all = (since: number) => Array.from({ length: BOLTS }, (_, index) => boltAt(index, since));

describe("the Elder Monk's stamp", () => {
  it("draws the sparks in to him before it, brighter as they close in", () => {
    const [early, late] = [boltAt(0, -1.2), boltAt(0, -0.1)];
    expect(Math.hypot(late.x, late.z)).toBeLessThan(Math.hypot(early.x, early.z));
    expect(late.bright).toBeGreaterThan(early.bright);
    expect(all(-3).every(({ bright }) => bright === 0)).toBe(true);
  });

  it("brings the bolts down one after the other, then leaves the sky dark", () => {
    expect(all(0).filter(({ bright }) => bright > 0)).toHaveLength(1);
    expect(all(0.3).filter(({ bright }) => bright > 0).length).toBeGreaterThan(3);
    expect(all(STORM_SECONDS + 0.01).every(({ bright }) => bright === 0)).toBe(true);
  });

  it("never lands one on him", () => {
    for (const { x, z } of all(0.2)) expect(Math.hypot(x, z)).toBeGreaterThan(0.4);
  });
});
