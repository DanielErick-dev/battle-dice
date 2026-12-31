import { describe, expect, it } from "vitest";
import { auroraAt, crackedTo, crackLightAt, risenAt, howlingAt } from "./breaking";
import { FLOE, floeOutline, IMPACT, spears } from "./layout";

describe("the ice under Bjorn's fist", () => {
  it("is whole until the blow", () => {
    expect(crackedTo(null)).toBe(0);
    expect(risenAt(null, 1)).toBe(0);
    expect(crackLightAt(3, null)).toBe(0);
  });

  it("bursts nearest the blow first, and all of it soon after", () => {
    expect(risenAt(0.4, 0.4)).toBeGreaterThan(risenAt(0.4, 1.6));
    for (const { away } of spears(24)) expect(risenAt(1.6, away)).toBe(1);
  });

  it("lights the sky with his roar, then lets it settle", () => {
    expect(auroraAt(0.1)).toBe(auroraAt(null));
    expect(auroraAt(0.8)).toBeGreaterThan(auroraAt(6));
    expect(auroraAt(6)).toBeGreaterThan(auroraAt(null));
  });
});

describe("where the ice lies", () => {
  it("has his fist and every spear on the floe, the spears behind him", () => {
    const nearest = Math.min(...floeOutline(22).map(([x, z]) => Math.hypot(x, z)));
    expect(nearest).toBeGreaterThan(FLOE.reach * 0.8);
    expect(Math.hypot(IMPACT.x, IMPACT.z)).toBeLessThan(nearest);
    for (const { x, z } of spears(24)) {
      expect(z).toBeLessThan(0.1);
      expect(Math.hypot(x, z)).toBeLessThan(FLOE.reach);
    }
  });
});

describe("the wolves", () => {
  it("howl after the blow, stop, and howl again later", () => {
    expect(howlingAt(null, 0.7)).toBe(false);
    expect(howlingAt(0.5, 0.7)).toBe(false);
    expect(howlingAt(1, 0.7)).toBe(true);
    expect(howlingAt(5, 0.7)).toBe(false);
    expect(howlingAt(14, 0.7)).toBe(true);
  });
});
