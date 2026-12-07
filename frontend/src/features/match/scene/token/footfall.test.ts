import { describe, expect, it } from "vitest";
import { FOOTFALL_SECONDS, stepFootfall } from "./footfall";

function footfalls(seconds: number, stride: number): number {
  let left = FOOTFALL_SECONDS / 2;
  let count = 0;
  for (let t = 0; t < seconds; t += 1 / 60) {
    const step = stepFootfall(left, 1 / 60, stride);
    left = step.left;
    if (step.fell) count++;
  }
  return count;
}

describe("footfalls", () => {
  it("land about four times a second at a full run", () => {
    expect(footfalls(1, 1)).toBeGreaterThanOrEqual(3);
    expect(footfalls(1, 1)).toBeLessThanOrEqual(5);
  });

  it("space out with a slower stride and stop standing still", () => {
    expect(footfalls(2, 0.5)).toBeLessThan(footfalls(2, 1));
    expect(footfalls(2, 0)).toBe(0);
  });

  it("the first foot of a run lands half a step in", () => {
    expect(stepFootfall(0.01, 0.2, 0)).toEqual({ left: FOOTFALL_SECONDS / 2, fell: false });
    expect(stepFootfall(FOOTFALL_SECONDS / 2, FOOTFALL_SECONDS / 2, 1).fell).toBe(true);
  });
});
