import { describe, expect, it } from "vitest";
import { featherAt, FEATHERS } from "./feathers";
import { sunShieldGeometry } from "./sunShield";

describe("the heaven cards' effects", () => {
  it("lets every feather fall round the figure and be gone at the end", () => {
    for (let index = 0; index < FEATHERS; index++) {
      let last = Infinity;
      for (let t = 0; t <= 1; t += 0.05) {
        const { position, size } = featherAt(index, t);
        expect(position[1]).toBeLessThanOrEqual(last);
        expect(position[1]).toBeGreaterThan(0);
        // Never through the figure's middle.
        expect(Math.hypot(position[0], position[2])).toBeGreaterThan(0.35);
        expect(size).toBeGreaterThanOrEqual(0);
        last = position[1];
      }
      expect(featherAt(index, 1).size).toBe(0);
    }
  });

  it("makes a round shield about one across, facing forwards, with no broken vertex", () => {
    const geometry = sunShieldGeometry();
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    expect(max.x).toBeCloseTo(0.95, 1);
    expect(min.y).toBeCloseTo(-0.95, 1);
    expect(max.z).toBeGreaterThan(0.15);
    for (const name of ["position", "normal"])
      expect(Array.from(geometry.getAttribute(name).array).every(Number.isFinite)).toBe(true);
  });
});
