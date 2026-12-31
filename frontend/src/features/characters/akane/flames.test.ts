import { describe, expect, it } from "vitest";
import { createFlames } from "./flameShader";

describe("the flames of a place in one draw", () => {
  const geometry = createFlames([
    { at: [0, 0, 0], width: 1, seed: 0 },
    { at: [3, 0, 4], width: 0.5, seed: 2, glow: 1.3 },
  ]);

  it("keeps each flame's foot, width, seed and glow", () => {
    expect(geometry.instanceCount).toBe(2);
    expect([...geometry.getAttribute("aFoot").array]).toEqual([0, 0, 0, 3, 0, 4]);
    expect(geometry.getAttribute("aFlame").getZ(0)).toBe(1);
    expect(geometry.getAttribute("aFlame").getZ(1)).toBeCloseTo(1.3);
  });

  it("is bounded past its farthest flame, so it's only skipped off screen", () => {
    expect(geometry.boundingSphere!.radius).toBeGreaterThan(5.5);
  });
});
