import { Color } from "three";
import { describe, expect, it } from "vitest";
import { copyStretch, copyTint } from "./variation";

describe("each scattered copy's own look", () => {
  it("varies from spot to spot, within a mild range, and is the same at the same spot", () => {
    const shades = Array.from({ length: 30 }, (_, index) => copyTint(index * 3.1, index * 1.7, new Color()));
    const lights = shades.map((shade) => shade.r + shade.g + shade.b);
    expect(Math.max(...lights) - Math.min(...lights)).toBeGreaterThan(0.3);
    for (const shade of shades)
      for (const channel of [shade.r, shade.g, shade.b]) {
        expect(channel).toBeGreaterThan(0.7);
        expect(channel).toBeLessThan(1.3);
      }
    expect(copyTint(5, 7, new Color()).equals(copyTint(5, 7, new Color()))).toBe(true);
    const [x, z] = copyStretch(2, 9);
    expect(x).toBeGreaterThanOrEqual(0.88);
    expect(z).toBeLessThanOrEqual(1.12);
  });
});
