import { describe, expect, it } from "vitest";
import { drawnIn } from "./MarbleSlab";

describe("a slab drawn in", () => {
  it("moves every side the same way in, whichever way round it's listed", () => {
    const square: [number, number][] = [
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ];
    for (const outline of [square, [...square].reverse()]) {
      for (const [x, z] of drawnIn(outline, 0.25)) {
        expect(Math.abs(x)).toBeCloseTo(0.75);
        expect(Math.abs(z)).toBeCloseTo(0.75);
      }
    }
  });
});
