import { describe, expect, it } from "vitest";
import { CAST_PARTICLE_COUNT, castParticles } from "./castParticles";

describe("castParticles", () => {
  it("is the same for the same seed and differs for another", () => {
    expect(castParticles("burst", 7)).toEqual(castParticles("burst", 7));
    expect(castParticles("burst", 7)).not.toEqual(castParticles("burst", 8));
  });

  it("fans a burst all the way around from its centre", () => {
    const sparks = castParticles("burst", 3);
    expect(sparks).toHaveLength(CAST_PARTICLE_COUNT);
    const quadrants = new Set(sparks.map((spark) => `${Math.sign(spark.dx)}${Math.sign(spark.dy)}`));
    expect(quadrants.size).toBe(4);
    for (const spark of sparks) {
      expect(spark.startX).toBe(0);
      expect(spark.startY).toBe(0);
      expect(Math.hypot(spark.dx, spark.dy)).toBeGreaterThanOrEqual(50);
      expect(Math.hypot(spark.dx, spark.dy)).toBeLessThanOrEqual(120);
    }
  });

  it("spreads rising sparks over the card and sends every one upward", () => {
    const sparks = castParticles("rise", 11, { width: 160, height: 240 }, 20);
    expect(sparks).toHaveLength(20);
    for (const spark of sparks) {
      expect(Math.abs(spark.startX)).toBeLessThanOrEqual(80);
      expect(Math.abs(spark.startY)).toBeLessThanOrEqual(120);
      expect(spark.dy).toBeLessThan(0);
      expect(spark.delay).toBeGreaterThanOrEqual(0);
      expect(spark.delay).toBeLessThanOrEqual(0.25);
    }
  });
});
