import { describe, expect, it } from "vitest";
import { drapeShares, redrape } from "./skirt.mjs";

const KNEE = [0.1, 0.5, 0];
const sum = (values) => values.reduce((all, value) => all + value, 0);

describe("drapeShares", () => {
  it("splits the middle evenly and leans each side to its own leg", () => {
    expect(drapeShares([0, 0.9], KNEE, 0.4)).toEqual([0.5, 0.5, 0, 0]);
    const [left, right] = drapeShares([0.1, 0.9], KNEE, 0.4);
    expect(left).toBeGreaterThan(right);
    expect(right).toBeGreaterThan(0);
  });

  it("follows the thighs above the knees and the shins below", () => {
    expect(drapeShares([0, 0.1], KNEE, 0.4)).toEqual([0, 0, 0.5, 0.5]);
  });

  it("always adds up to one and never jumps from one leg to the other", () => {
    let before = null;
    for (let x = -0.12; x <= 0.12; x += 0.005) {
      const shares = drapeShares([x, 0.48], KNEE, 0.4);
      expect(sum(shares)).toBeCloseTo(1);
      if (before) expect(Math.abs(shares[0] + shares[2] - before[0] - before[2])).toBeLessThan(0.05);
      before = shares;
    }
  });
});

describe("redrape", () => {
  const legs = new Set([1, 2, 3, 4]);
  const drape = [
    [1, 0.5],
    [2, 0.5],
  ];

  it("hands over only what the legs held", () => {
    const held = new Map(
      redrape(
        [
          [0, 0.4],
          [3, 0.6],
        ],
        legs,
        drape,
        1,
      ),
    );
    expect(held.get(0)).toBeCloseTo(0.4);
    expect(held.get(1)).toBeCloseTo(0.3);
    expect(held.get(2)).toBeCloseTo(0.3);
    expect(held.has(3)).toBe(false);
  });

  it("leaves a vertex off the cloth alone", () => {
    expect(redrape([[3, 1]], legs, drape, 0)).toEqual([[3, 1]]);
  });
});
