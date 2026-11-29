import { describe, expect, it } from "vitest";
import { closeUpBlur, MIN_ZOOM } from "./rigTuning";

describe("close-up depth of field", () => {
  it("stays sharp at the usual framings and blurs fully at the nearest zoom", () => {
    expect(closeUpBlur(10, 10)).toBe(0);
    expect(closeUpBlur(30, 10)).toBe(0);
    expect(closeUpBlur(10 * MIN_ZOOM, 10)).toBe(1);
  });

  it("grows as the camera comes in", () => {
    expect(closeUpBlur(8, 10)).toBeGreaterThan(closeUpBlur(9, 10));
  });
});
