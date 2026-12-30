import { describe, expect, it } from "vitest";
import { closeUpLift, MIN_ZOOM } from "./rigTuning";

describe("closeUpLift", () => {
  it("aims at the ground from the usual framings and at the face from the nearest", () => {
    expect(closeUpLift(10, 10)).toBe(0);
    expect(closeUpLift(10 * MIN_ZOOM, 10)).toBeCloseTo(2.25);
    expect(closeUpLift(4, 10)).toBeGreaterThan(closeUpLift(5, 10));
  });
});
