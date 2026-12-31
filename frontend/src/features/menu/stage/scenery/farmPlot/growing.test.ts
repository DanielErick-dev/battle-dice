import { describe, expect, it } from "vitest";
import { YARD } from "./layout";
import { blowAt, clodAt, flownInAt, grownAt, roundAt, SECOND_BLOW, startledAt } from "./growing";

describe("his plot under the hoe", () => {
  it("grows from sprouts, half at the first blow and whole at the second", () => {
    expect(grownAt(null, 0)).toBeCloseTo(0.1);
    expect(grownAt(SECOND_BLOW - 0.01, 0)).toBeGreaterThan(0.4);
    expect(grownAt(SECOND_BLOW - 0.01, 0)).toBeLessThan(0.6);
    expect(grownAt(20, 1.4)).toBeCloseTo(1);
  });

  it("knows which blow fell last", () => {
    expect(blowAt(null)).toBeNull();
    expect(blowAt(0.5)).toEqual({ blow: 0, ago: 0.5 });
    expect(blowAt(SECOND_BLOW + 1)?.blow).toBe(1);
  });

  it("throws clods up and lets them lie where they fall", () => {
    const speed = { out: 1, up: 1.5 };
    expect(clodAt(speed, 0.3).up).toBeGreaterThan(0);
    expect(clodAt(speed, 9).up).toBeCloseTo(0);
    expect(clodAt(speed, 9).out).toBe(clodAt(speed, 5).out);
  });

  it("walks a bird round its stops without a jump in place or heading", () => {
    const { stops } = YARD.hen;
    let before = roundAt(stops, 0.17, 0);
    let walked = false;
    for (let t = 0.05; t < 60; t += 0.05) {
      const now = roundAt(stops, 0.17, t);
      walked ||= now.walking;
      expect(Math.hypot(now.x - before.x, now.z - before.z)).toBeLessThan(0.02);
      expect(Math.cos(now.turn - before.turn)).toBeGreaterThan(0.75);
      before = now;
    }
    expect(walked).toBe(true);
  });

  it("startles them all, and only the rooster crows about it", () => {
    expect(startledAt(null, 0, true)).toBeNull();
    expect(startledAt(0.6, 2, false)?.clip).toBe("flutter");
    expect(startledAt(SECOND_BLOW + 2, 0, true)?.clip).toBe("crow");
    expect(startledAt(SECOND_BLOW + 2, 0, false)).toBeNull();
    expect(flownInAt(9, 1)).toBe(1);
  });
});
