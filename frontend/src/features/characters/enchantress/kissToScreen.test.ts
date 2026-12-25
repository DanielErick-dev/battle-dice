import { describe, expect, it } from "vitest";
import { approach, beatingSize, cracking, SCREEN_KISS, SCREEN_KISS_LANDS } from "./kissToScreen";

describe("the kiss blown at the screen", () => {
  it("waits on her lips, then only ever comes closer until it lands", () => {
    expect(approach(SCREEN_KISS.swell)).toBe(0);
    const steps = Array.from({ length: 20 }, (_, index) =>
      approach(SCREEN_KISS.swell + (index / 19) * SCREEN_KISS.flight),
    );
    expect(steps.every((step, index) => index === 0 || step > steps[index - 1]!)).toBe(true);
    expect(approach(SCREEN_KISS_LANDS)).toBeCloseTo(1);
    expect(approach(SCREEN_KISS_LANDS + 5)).toBeCloseTo(1);
  });

  it("starts from nothing and never shrinks under its full size while it beats", () => {
    expect(beatingSize(0)).toBe(0);
    for (let age: number = SCREEN_KISS.swell; age < SCREEN_KISS_LANDS; age += 0.05) {
      expect(beatingSize(age)).toBeGreaterThanOrEqual(1);
      expect(beatingSize(age)).toBeLessThan(1.3);
    }
  });

  it("looks whole as it leaves her and is cracked through as it lands", () => {
    expect(cracking(SCREEN_KISS.swell)).toBe(0);
    expect(cracking(SCREEN_KISS_LANDS)).toBeCloseTo(1);
  });
});
