import { describe, expect, it } from "vitest";
import { unchainedGust, unchainedStroke } from "./fallenEntrance";

describe("the fallen angel's entrance", () => {
  it("folds the wings, throws them open as he breaks loose, then leaves them to beat on their own", () => {
    expect(unchainedStroke(-2)).toBeCloseTo(0);
    expect(unchainedStroke(-0.1)).toBe(0.8);
    expect(unchainedStroke(0.5)).toBe(-0.95);
    expect(unchainedStroke(3)).toBeNull();
  });

  it("never jumps from one frame to the next", () => {
    for (let t = -2; t < 2; t += 1 / 240) {
      const step = Math.abs((unchainedStroke(t + 1 / 240) ?? 0) - (unchainedStroke(t) ?? 0));
      expect(step).toBeLessThan(0.06);
    }
  });

  it("shakes the stage only once he is loose", () => {
    expect(unchainedGust(-0.01)).toBe(0);
    expect(unchainedGust(0)).toBe(1);
    expect(unchainedGust(1.2)).toBe(0);
  });
});
