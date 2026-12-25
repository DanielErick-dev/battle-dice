import { describe, expect, it } from "vitest";
import { cloudHeights } from "./cloudRelief";

describe("the sea of clouds' relief", () => {
  const size = 64;
  const heights = cloudHeights(size);

  it("stays between 0 and 1 and has both heads and folds", () => {
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...heights)).toBeLessThanOrEqual(1);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.4);
  });

  it("wraps round without a seam", () => {
    const step = (a: number, b: number) => Math.abs(heights[a]! - heights[b]!);
    let seam = 0;
    let inner = 0;
    for (let row = 0; row < size; row++) {
      seam += step(row * size, row * size + size - 1);
      inner += step(row * size + 31, row * size + 32);
    }
    expect(seam).toBeLessThan(inner * 2.5);
  });
});
