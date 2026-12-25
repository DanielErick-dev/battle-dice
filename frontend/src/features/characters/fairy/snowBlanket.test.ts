import { describe, expect, it } from "vitest";
import { TILE_PITCH } from "@/features/shared/board/boardLayout";
import { SQUARE_SLAB } from "@/features/shared/board/slab";
import { snowBlanket, snowDepth } from "./snowBlanket";

describe("the snow blanket", () => {
  it("lies thin along the way, banks up by the kerbs and runs out past the sides and the ends", () => {
    const mean = (side: number, end: number) => {
      let sum = 0;
      for (let spot = 0; spot < 200; spot++) sum += snowDepth(side, end, spot * 1.37, spot * 0.61);
      return sum / 200;
    };
    expect(mean(1, 1)).toBeGreaterThan(0.02);
    expect(mean(0.3, 1)).toBeGreaterThan(mean(1, 1) * 2);
    expect(mean(-0.4, 1)).toBeLessThan(mean(0.3, 1) / 2);
    expect(mean(-2, 1)).toBeLessThan(0);
    expect(mean(1, -2)).toBeLessThan(0);
  });

  it("faces up, and is as deep as its neighbour's on the line between them", () => {
    const normals = snowBlanket(SQUARE_SLAB, [0, 0]).getAttribute("normal");
    for (let index = 0; index < normals.count; index++) expect(normals.getY(index)).toBeGreaterThan(0);
    // Both are measured from the seam and the spot in the world.
    const seam = TILE_PITCH / 2;
    expect(snowDepth(0.6, 0, seam, 0.3)).toBe(snowDepth(0.6, 0, -seam + TILE_PITCH, 0.3));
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
