import { describe, expect, it } from "vitest";
import { flashAt, gongAt, thrownBack, windAt } from "./storm";

describe("the storm round the Monk", () => {
  it("blows hard until the bolt, then settles into his calm", () => {
    expect(windAt(null)).toBe(1);
    expect(windAt(0)).toBeCloseTo(1);
    expect(windAt(12)).toBeLessThan(0.2);
  });

  it("rings the gong only once struck, and ever softer", () => {
    expect(gongAt(3, null).ringing).toBe(0);
    expect(gongAt(3, 1).ringing).toBeGreaterThan(gongAt(3, 4).ringing);
  });

  it("starts the gong's swing from where it hung", () => {
    expect(gongAt(5, 0).swing).toBeCloseTo(gongAt(5, null).swing);
  });

  it("throws the clouds back and lets them creep in again", () => {
    expect(thrownBack(null)).toBe(0);
    expect(thrownBack(0.35)).toBeGreaterThan(0.5);
    expect(thrownBack(20)).toBeLessThan(0.01);
  });

  it("keeps each cloud dark most of the time", () => {
    const lit = Array.from({ length: 1000 }, (_, step) => flashAt(step * 0.02, 4)).filter((flash) => flash > 0.05);
    expect(lit.length).toBeGreaterThan(10);
    expect(lit.length).toBeLessThan(200);
  });
});
