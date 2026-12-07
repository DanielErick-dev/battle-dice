import { describe, expect, it } from "vitest";
import { lightning, moonCover, strikeSeed } from "./weather";

describe("the island's weather", () => {
  it("keeps one spot in the sky for the whole of a lightning strike", () => {
    const lit = Array.from({ length: 10_000 }, (_, step) => step * 0.01).filter((time) => lightning(time) > 0);
    expect(lit.length).toBeGreaterThan(0);
    // The first strike's flickers, all within its flash.
    const first = lit.filter((time) => time - lit[0]! < 0.6);
    const seeds = new Set(first.map(strikeSeed));
    expect(seeds.size).toBe(1);
    const all = Array.from({ length: 2000 }, (_, second) => strikeSeed(second * 7.3));
    expect(all.every((seed) => seed >= 0 && seed < 1)).toBe(true);
  });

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

describe("cloud over the moon", () => {
  it("drifts slowly: never jumps between nearby moments", () => {
    for (let time = 0; time < 600; time += 0.1) {
      expect(Math.abs(moonCover(time + 0.1) - moonCover(time))).toBeLessThan(0.05);
    }
  });
});
