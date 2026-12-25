import { describe, expect, it } from "vitest";
import { TILE_HEIGHT } from "@/features/shared/board/boardLayout";
import { SQUARE_SLAB } from "@/features/shared/board/slab";
import { cragSlab } from "./crag";

describe("a crag slab", () => {
  const position = cragSlab(SQUARE_SLAB, [3, 7]).getAttribute("position");
  const spots = Array.from({ length: position.count }, (_, i) => ({
    x: position.getX(i),
    y: position.getY(i),
    z: position.getZ(i),
  }));

  it("is level where the marks and figures are, and never rises over a plain slab", () => {
    for (const { x, y, z } of spots) {
      expect(y).toBeLessThanOrEqual(TILE_HEIGHT / 2 + 1e-6);
      if (Math.hypot(x, z) < 0.5) expect(y).toBeCloseTo(TILE_HEIGHT / 2);
    }
  });

  it("keeps near the slab it stands for and reaches under the ground", () => {
    expect(Math.max(...spots.map(({ x }) => Math.abs(x)))).toBeLessThan(1.35);
    expect(Math.min(...spots.map(({ y }) => y))).toBeLessThan(-TILE_HEIGHT / 2 - 0.04);
  });

  it("faces up on top", () => {
    const normal = cragSlab(SQUARE_SLAB, [3, 7]).getAttribute("normal");
    expect(normal.getY(0)).toBeGreaterThan(0.95);
  });

  it("breaks differently on every tile", () => {
    const other = cragSlab(SQUARE_SLAB, [5, 1]).getAttribute("position");
    expect(Array.from(other.array)).not.toEqual(Array.from(position.array));
  });
});
