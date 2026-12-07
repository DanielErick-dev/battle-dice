import { describe, expect, it } from "vitest";
import { FLICKER_SECONDS, flickerAt } from "./lampFlicker";

describe("the lamps stuttering at a dark ability", () => {
  it("cut out at times during the stutter and are steady outside it", () => {
    expect(flickerAt(-0.1)).toBe(1);
    expect(flickerAt(FLICKER_SECONDS)).toBe(1);
    const samples = Array.from({ length: 40 }, (_, index) => flickerAt((index / 40) * FLICKER_SECONDS * 0.7));
    expect(Math.min(...samples)).toBeLessThan(0.1);
    expect(Math.max(...samples)).toBeGreaterThan(0.6);
  });

  it("steady back to full by the end", () => {
    expect(flickerAt(FLICKER_SECONDS * 0.99)).toBeGreaterThan(0.95);
  });
});
