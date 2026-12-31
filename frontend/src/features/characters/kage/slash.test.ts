import { describe, expect, it } from "vitest";
import { bladeAt, burnAt, CUTS, SLASH_SECONDS, swellAt, waveAt } from "./slash";

describe("the Susanoo's sword", () => {
  it("sweeps from one side to the other", () => {
    expect(bladeAt(0)).toBeLessThan(-2);
    expect(bladeAt(1)).toBeGreaterThan(2);
  });

  it("is gone when it's over", () => {
    for (const { from } of CUTS) expect(burnAt(SLASH_SECONDS - from)).toBe(0);
    expect(waveAt(SLASH_SECONDS).left).toBe(0);
  });

  it("shows nothing before its time", () => {
    expect(burnAt(-0.1)).toBe(0);
    expect(waveAt(0).left).toBe(0);
  });
});

describe("her breeze", () => {
  it("swells the fires and lets them settle", () => {
    expect(swellAt(0)).toBe(0);
    expect(swellAt(0.5)).toBe(1);
    expect(swellAt(3)).toBe(0);
  });
});
