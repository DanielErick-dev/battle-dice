import { describe, expect, it } from "vitest";
import { arcHeight, chunkLayout, DUST, dustVelocities } from "./frostSlamLayout";

describe("Bjorn's frost slam", () => {
  it("lays out the same dust and chunks every time", () => {
    expect(chunkLayout()).toEqual(chunkLayout());
    expect(dustVelocities()).toHaveLength(DUST);
  });

  it("throws things up in an arc that comes back to rest on the floor", () => {
    expect(arcHeight(2, 0, 4)).toBe(0);
    expect(arcHeight(2, 0.5, 4)).toBeCloseTo(0.5);
    expect(arcHeight(2, 5, 4)).toBe(0);
  });
});
