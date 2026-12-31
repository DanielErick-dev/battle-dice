import { describe, expect, it } from "vitest";
import { asSkin } from "./handSkin.mjs";

describe("hands matched to the neck", () => {
  it("lands the average on the neck's skin and keeps the shading round it", () => {
    const [hand, neck] = [
      [120, 60, 50],
      [210, 170, 150],
    ];
    expect(asSkin(hand, hand, neck)).toEqual(neck);
    expect(asSkin([60, 30, 25], hand, neck)[0]).toBeLessThan(neck[0]);
    expect(Math.max(...asSkin([255, 255, 255], hand, neck))).toBe(255);
  });
});
