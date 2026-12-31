import { describe, expect, it } from "vitest";
import { paintSkin } from "./wornSkin";

describe("the skin of worn surfaces", () => {
  const size = 128;
  const skin = paintSkin(size);
  const high = (x: number, y: number) => skin[(y * size + x) * 4]!;

  it("repeats without a seam", () => {
    const step = (from: number, to: number) =>
      Array.from({ length: size }, (_, y) => Math.abs(high(from, y) - high(to, y))).reduce((sum, gap) => sum + gap) /
      size;
    const inside = Array.from({ length: size - 1 }, (_, x) => step(x, x + 1));
    expect(step(size - 1, 0)).toBeLessThanOrEqual(Math.max(...inside));
  });

  it("uses the whole range, and leans no way overall", () => {
    const heights = Array.from({ length: size * size }, (_, index) => skin[index * 4]!);
    expect(Math.min(...heights)).toBe(0);
    expect(Math.max(...heights)).toBe(255);
    const lean = heights.reduce((sum, _, index) => sum + skin[index * 4 + 2]!, 0) / heights.length;
    expect(lean).toBeCloseTo(127.5, -0.5);
  });
});
