import { describe, expect, it } from "vitest";
import { candles, CONTRACTS, DAIS } from "./layout";
import { burningAt, linesAt, RAISED_AFTER, unrolledAt, writtenAt } from "./signing";

describe("what the Scribe writes", () => {
  it("is blank and rolled up until his pen moves", () => {
    for (const { turn } of CONTRACTS) {
      expect(unrolledAt(null, turn)).toBe(0);
      expect(linesAt(null, turn)).toBe(0);
    }
  });

  it("never has a line on a sheet still rolled above it", () => {
    for (const { turn } of CONTRACTS)
      for (let since = 0; since < 4; since += 0.05)
        expect(linesAt(since, turn)).toBeLessThanOrEqual(unrolledAt(since, turn) + 1e-9);
  });

  it("is whole before he raises his arms, and burns only then", () => {
    expect(writtenAt(RAISED_AFTER)).toBe(1);
    for (const { turn } of CONTRACTS) expect(linesAt(RAISED_AFTER, turn)).toBeCloseTo(1);
    expect(burningAt(RAISED_AFTER - 0.01)).toBe(0);
    expect(burningAt(RAISED_AFTER + 0.4)).toBeGreaterThan(0.8);
    expect(burningAt(60)).toBeCloseTo(0.25);
  });
});

describe("the candles", () => {
  it("stand on the dais, out of the way of his feet", () => {
    for (const { x, z } of candles(24)) {
      expect(Math.hypot(x, z)).toBeLessThan(DAIS.radius);
      expect(z).toBeLessThan(1.1);
    }
  });
});
