import { describe, expect, it } from "vitest";
import { DAY_SECONDS, daylight, hourAt, rainAt, twilight, wetnessAt, worldOverride } from "./clock";

describe("the world clock", () => {
  it("starts in the evening and goes round a whole day", () => {
    expect(daylight(hourAt(0))).toBe(0);
    expect(hourAt(DAY_SECONDS)).toBeCloseTo(hourAt(0));
  });

  it("is dark at midnight, bright at noon, glowing at dawn and dusk", () => {
    expect(daylight(0)).toBe(0);
    expect(daylight(12)).toBe(1);
    expect(twilight(6.2)).toBeGreaterThan(0.8);
    expect(twilight(12)).toBe(0);
  });

  it("opens dry, rains in showers that rise and fade, and the ground dries after", () => {
    expect(rainAt(10)).toBe(0);
    const samples = Array.from({ length: 6000 }, (_, second) => rainAt(second));
    expect(Math.max(...samples)).toBe(1);
    expect(samples.every((rain) => rain >= 0 && rain <= 1)).toBe(true);
    const lastRain = samples.findLastIndex((rain) => rain > 0);
    expect(wetnessAt(lastRain + 20)).toBeGreaterThan(0);
    expect(wetnessAt(lastRain + 120)).toBe(0);
  });

  it("can be shifted from the meter to any hour or weather, wrapping round midnight", () => {
    try {
      worldOverride.hours = -21;
      expect(hourAt(0)).toBeCloseTo(23.5);
      worldOverride.rain = 1;
      expect(rainAt(10)).toBe(1);
      expect(wetnessAt(10)).toBe(1);
    } finally {
      worldOverride.hours = 0;
      worldOverride.rain = null;
    }
  });
});
