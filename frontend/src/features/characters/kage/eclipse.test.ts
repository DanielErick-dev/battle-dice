import { describe, expect, it } from "vitest";
import { climbAt, duskAt, flashAt, settledAt, swallowedAt, TOTALITY, whirlAt } from "./eclipse";

describe("the Eternal Eclipse", () => {
  it("climbs before it closes and settles after", () => {
    expect(climbAt(TOTALITY)).toBe(1);
    expect(swallowedAt(0.5)).toBe(0);
    expect(swallowedAt(TOTALITY)).toBeCloseTo(1);
    expect(settledAt(TOTALITY)).toBe(0);
    expect(settledAt(10)).toBe(1);
  });

  it("flashes only as it closes", () => {
    expect(flashAt(TOTALITY)).toBe(1);
    expect(flashAt(TOTALITY + 0.6)).toBeLessThan(0.001);
  });

  it("darkens the world only while it fills the sky", () => {
    expect(duskAt(0)).toBe(0);
    expect(duskAt(TOTALITY + 0.5)).toBeGreaterThan(0.5);
    expect(duskAt(10)).toBe(0);
  });

  it("never turns back", () => {
    for (let t = 0; t < 12; t += 0.1) expect(whirlAt(t + 0.1)).toBeGreaterThanOrEqual(whirlAt(t));
  });
});
