import { describe, expect, it } from "vitest";
import { scaleAt } from "./scaleSway";

const BEATS = { outSeconds: 0.5, weighSeconds: 1, levelSeconds: 3, awaySeconds: 4 };

describe("scaleAt", () => {
  it("is only there between coming out and going away", () => {
    expect(scaleAt(BEATS, 0.4).grown).toBe(0);
    expect(scaleAt(BEATS, 2).grown).toBe(1);
    expect(scaleAt(BEATS, 4).grown).toBe(0);
  });

  it("sinks one pan, then the other, and comes level", () => {
    expect(scaleAt(BEATS, 0.9).tip).toBeCloseTo(0);
    const tips = Array.from({ length: 21 }, (_, step) => scaleAt(BEATS, 1 + step / 10).tip);
    expect(Math.max(...tips)).toBeGreaterThan(0.25);
    expect(Math.min(...tips)).toBeLessThan(-0.15);
    expect(scaleAt(BEATS, 3).tip).toBeCloseTo(0);
  });

  it("shines as it settles", () => {
    expect(scaleAt(BEATS, 2.9).shine).toBe(0);
    expect(scaleAt(BEATS, 3).shine).toBe(1);
    expect(scaleAt(BEATS, 3.5).shine).toBeCloseTo(0.25);
  });
});
