import { describe, expect, it } from "vitest";
import { climbedAt, CLIMB_SECONDS, hatchedAt, wallAt } from "./blaze";

describe("the fire on Akane's stage", () => {
  it("is out until the snap", () => {
    expect(wallAt(null)).toBe(0);
    expect(wallAt(0)).toBe(0);
    expect(climbedAt(null)).toBeLessThan(0);
    expect(hatchedAt(null, 0)).toBe(0);
  });

  it("roars up, then burns on low", () => {
    expect(wallAt(0.55)).toBeGreaterThan(0.95);
    expect(wallAt(12)).toBeGreaterThan(0.4);
    expect(wallAt(12)).toBeLessThan(0.45);
  });

  it("climbs the trees and hatches every butterfly", () => {
    expect(climbedAt(CLIMB_SECONDS)).toBeCloseTo(1);
    expect(hatchedAt(0.7, 0)).toBeGreaterThan(hatchedAt(0.7, 0.5));
    expect(hatchedAt(3, 1)).toBe(1);
  });
});
