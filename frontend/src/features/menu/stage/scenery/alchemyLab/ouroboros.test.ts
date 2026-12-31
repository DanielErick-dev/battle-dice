import { describe, expect, it } from "vitest";
import { BREW_Y, RING } from "./layout";
import { girthAt, SERPENT_LENGTH, snoutAt, wayAt } from "./ouroboros";

const distance = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(...a.map((value, axis) => value - b[axis]!));

describe("the ouroboros", () => {
  it("waits in the brew until the vial is poured, then only goes forward", () => {
    expect(snoutAt(null)).toBeLessThan(0);
    for (let since = 0; since < 12; since += 0.1) expect(snoutAt(since + 0.1)).toBeGreaterThan(snoutAt(since));
  });

  it("never jumps along its way", () => {
    for (let along = 0; along < 14; along += 0.01) {
      expect(distance(wayAt(along, 3), wayAt(along + 0.01, 3))).toBeLessThan(0.03);
    }
  });

  it("leaves the cauldron and ends with its tail in its jaws", () => {
    const snout = snoutAt(6);
    const tail = wayAt(snout - SERPENT_LENGTH, 6);
    expect(distance(wayAt(snout, 6), tail)).toBeLessThan(0.15);
    expect(wayAt(0, 6)[1]).toBeCloseTo(BREW_Y);
    expect(tail[1]).toBeGreaterThan(RING.y - RING.radius * 1.05);
  });

  it("tapers to its tail", () => {
    expect(girthAt(1)).toBeLessThan(girthAt(0.3) / 5);
  });
});
