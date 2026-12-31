import { describe, expect, it } from "vitest";
import { GROUND, POOL } from "./layout";
import { columnAt, serpentAt, sinceSplash, surgeOf, WAKES } from "./peak";

const TIMES = Array.from({ length: 400 }, (_, step) => step * 0.05);

describe("the elements on Tenzai's summit", () => {
  it("wake one after the other, and settle", () => {
    expect(surgeOf("water", null)).toBe(0);
    expect(surgeOf("water", 0.35)).toBeGreaterThan(0.9);
    expect(surgeOf("wind", 0.35)).toBe(0);
    expect(surgeOf("wind", WAKES.wind + 0.35)).toBeGreaterThan(0.9);
    expect(surgeOf("fire", 14)).toBeLessThan(0.01);
  });

  it("send the serpent under the ground only at the pool", () => {
    const under = TIMES.map((t) => serpentAt(t)).filter(([, y]) => y < GROUND);
    expect(under.length).toBeGreaterThan(10);
    for (const [x, , z] of under) expect(Math.hypot(x - POOL.x, z - POOL.z)).toBeLessThan(POOL.radius * 1.9);
  });

  it("keep the serpent clear of him", () => {
    for (const t of TIMES) {
      const [x, , z] = serpentAt(t);
      expect(Math.hypot(x, z)).toBeGreaterThan(0.9);
    }
  });

  it("splash as it crosses the pool's skin", () => {
    const crossing = TIMES.find((t) => serpentAt(t)[1] > GROUND !== serpentAt(t + 0.05)[1] > GROUND)!;
    expect(Math.min(sinceSplash(crossing), sinceSplash(crossing + 0.15))).toBeLessThan(0.3);
  });

  it("raise every column as the earth answers", () => {
    expect(columnAt(3, 0, 1)).toBeGreaterThan(columnAt(3, 0, 0));
    expect(columnAt(3, 0, 1)).toBeLessThanOrEqual(1);
  });
});
