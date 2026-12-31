import { describe, expect, it } from "vitest";
import { crowAt, fireAt, lidAt, whirlAt } from "./genjutsu";

describe("the shrine under her eye", () => {
  it("sleeps until the seal", () => {
    expect([lidAt(null, 3), whirlAt(null), fireAt(null)]).toEqual([0, 0, 0]);
    expect(crowAt(null, 2)).toBeNull();
  });

  it("opens the eye as a slit first, then wide, and lets it blink", () => {
    expect(lidAt(0.35, 1)).toBeLessThan(0.2);
    expect(lidAt(1, 1)).toBe(1);
    expect(lidAt(20, 7.3 * 4 + 0.14)).toBeCloseTo(0);
  });

  it("whirls its marks, then only drifts them", () => {
    expect(whirlAt(1) - whirlAt(0)).toBeGreaterThan(6);
    expect(whirlAt(11) - whirlAt(10)).toBeLessThan(0.5);
  });

  it("keeps the fire lit and brings every crow home", () => {
    expect(fireAt(30)).toBeGreaterThan(0.6);
    for (let index = 0; index < 9; index++) {
      expect(crowAt(3, index)).not.toBeNull();
      expect(crowAt(13, index)).toBeNull();
    }
  });
});
