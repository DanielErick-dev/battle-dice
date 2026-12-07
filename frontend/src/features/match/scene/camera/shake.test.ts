import { describe, expect, it } from "vitest";
import { SHAKE_AMPLITUDE, TRAUMA_DECAY } from "./rigTuning";
import { decayTrauma, shakeOffset } from "./shake";

const size = ([x, y, z]: [number, number, number]) => Math.hypot(x, y, z);

describe("camera shake", () => {
  it("drains trauma to nothing within a second of a full knock", () => {
    expect(decayTrauma(1, 0.1)).toBeCloseTo(1 - 0.1 * TRAUMA_DECAY);
    expect(decayTrauma(1, 1)).toBe(0);
  });

  it("stays subtle for small knocks and never exceeds the amplitude", () => {
    const small = Math.max(...Array.from({ length: 50 }, (_, i) => size(shakeOffset(i * 0.013, 0.3, 1))));
    const big = Math.max(...Array.from({ length: 50 }, (_, i) => size(shakeOffset(i * 0.013, 1, 1))));
    expect(small).toBeLessThan(big * 0.15);
    expect(big).toBeLessThanOrEqual(SHAKE_AMPLITUDE * Math.hypot(1, 0.6, 1));
  });

  it("scales down, and off entirely at zero", () => {
    expect(size(shakeOffset(0.4, 1, 0.5))).toBeCloseTo(size(shakeOffset(0.4, 1, 1)) * 0.5);
    expect(shakeOffset(0.4, 1, 0)).toEqual([0, 0, 0]);
  });
});
