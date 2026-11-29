import { describe, expect, it } from "vitest";
import type { BufferGeometry } from "three";
import { TILE_GAP, TILE_PITCH, TILE_SIZE } from "@/features/shared/board/boardLayout";
import { SQUARE_SLAB } from "@/features/shared/board/slab";
import { profile, SNOW_CENTRE, SNOW_RIDGE, snowBlanket } from "./snowBlanket";

describe("the snow blanket", () => {
  it("lies thin on the walkway, heaps over the kerbs and spills down to the ground outside", () => {
    expect(profile(0.5)).toBeCloseTo(SNOW_CENTRE);
    expect(profile(0.08)).toBeCloseTo(SNOW_RIDGE);
    expect(profile(-0.24)).toBeLessThan(0);
  });

  it("faces up and is the same height where two neighbours' blankets meet", () => {
    const here = snowBlanket(SQUARE_SLAB, [0, 0]);
    here.computeVertexNormals();
    const normals = here.getAttribute("normal");
    let up = 0;
    for (let index = 0; index < normals.count; index++) up += normals.getY(index);
    expect(up).toBeGreaterThan(0);
    // The next tile along the way sits one pitch further on x; both blankets reach the midpoint of the gap.
    const seam = TILE_SIZE / 2 + TILE_GAP / 2;
    const row = (blanket: BufferGeometry, x: number) => {
      const position = blanket.getAttribute("position");
      const heights = new Map<string, number>();
      for (let index = 0; index < position.count; index++)
        if (Math.abs(position.getX(index) - x) < 1e-6)
          heights.set(position.getZ(index).toFixed(4), position.getY(index));
      return heights;
    };
    const mine = row(here, seam);
    const theirs = row(snowBlanket(SQUARE_SLAB, [TILE_PITCH, 0]), -seam);
    expect(mine.size).toBeGreaterThan(10);
    for (const [z, height] of mine) expect(theirs.get(z)).toBeCloseTo(height, 5);
  });

  it("keeps a layer over the walkway while it melts", () => {
    const centre = (thickness: number) => {
      const position = snowBlanket(SQUARE_SLAB, [0, 0], thickness).getAttribute("position");
      let nearest = { distance: Infinity, height: 0 };
      for (let index = 0; index < position.count; index++) {
        const distance = Math.hypot(position.getX(index), position.getZ(index));
        if (distance < nearest.distance) nearest = { distance, height: position.getY(index) };
      }
      return nearest.height;
    };
    expect(centre(0.3)).toBeGreaterThan(0);
    expect(centre(0.3)).toBeLessThan(centre(1));
  });

  it("sinks as it melts", () => {
    const top = (thickness: number) => {
      const position = snowBlanket(SQUARE_SLAB, [0, 0], thickness).getAttribute("position");
      let highest = -Infinity;
      for (let index = 0; index < position.count; index++) highest = Math.max(highest, position.getY(index));
      return highest;
    };
    expect(top(0.2)).toBeLessThan(top(1));
  });
});
