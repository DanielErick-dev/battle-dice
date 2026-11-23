import { describe, expect, it } from "vitest";
import { lightning, moonCover } from "./weather";

describe("the island's weather", () => {
  it("covers the moon now and then, and clears it", () => {
    const covers = Array.from({ length: 600 }, (_, second) => moonCover(second));
    expect(Math.max(...covers)).toBeGreaterThan(0.5);
    expect(Math.min(...covers)).toBe(0);
    expect(covers.every((cover) => cover >= 0 && cover <= 1)).toBe(true);
  });

  it("flashes lightning in short bursts, dark most of the time", () => {
    const samples = Array.from({ length: 6000 }, (_, tenth) => lightning(tenth / 10));
    const lit = samples.filter((flash) => flash > 0).length;
    expect(lit).toBeGreaterThan(0);
    expect(lit / samples.length).toBeLessThan(0.03);
  });
});
