import { describe, expect, it } from "vitest";
import { sharpest, SHARPNESS } from "./sharpness";

describe("how sharply the stage is drawn", () => {
  it("never draws more than the screen shows", () => {
    expect(sharpest(0, 1)).toBe(1);
    expect(sharpest(0, 3)).toBe(1.5);
  });

  it("lets go of sharpness step by step, and stops at the last", () => {
    expect(sharpest(1, 2)).toBe(1);
    expect(sharpest(2, 1)).toBeLessThan(1);
    expect(sharpest(9, 2)).toBe(SHARPNESS.at(-1));
  });
});
