import { describe, expect, it } from "vitest";
import { arcAt, draggedAt, openedAt, surgeAt } from "./collapse";

describe("the void behind him", () => {
  it("is shut until he comes, and stays open after", () => {
    expect(openedAt(null)).toBe(0);
    expect(openedAt(10)).toBeCloseTo(1);
    expect(surgeAt(0.4)).toBeGreaterThan(surgeAt(6));
  });

  it("drags the rocks in as it opens, then lets them go", () => {
    expect(draggedAt(null)).toBe(0);
    expect(draggedAt(0.6)).toBeGreaterThan(0.1);
    expect(draggedAt(15)).toBeCloseTo(0);
  });

  it("arcs now and then, never brighter than full", () => {
    const lights = Array.from({ length: 1000 }, (_, step) => arcAt(step * 0.02, 1).lit);
    expect(lights.some((lit) => lit > 0.5)).toBe(true);
    expect(lights.filter((lit) => lit > 0).length).toBeLessThan(200);
    expect(Math.max(...lights)).toBeLessThanOrEqual(1);
  });
});
