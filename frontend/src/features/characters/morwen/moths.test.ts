import { describe, expect, it } from "vitest";
import { mothAt, MOTHS } from "./moths";

describe("Morwen's moths", () => {
  it("circle her without flying through her, calm or stirred", () => {
    for (let index = 0; index < MOTHS; index++) {
      for (let time = 0; time < 30; time += 0.5) {
        for (const stir of [0, 1]) {
          const [x, y, z] = mothAt(index, time, stir).position;
          expect(Math.hypot(x, z)).toBeGreaterThan(0.55);
          expect(y).toBeGreaterThan(0.1);
          expect(y).toBeLessThan(3);
        }
      }
    }
  });

  it("fly the way they face", () => {
    for (let index = 0; index < MOTHS; index++) {
      const [now, next] = [mothAt(index, 4, 0), mothAt(index, 4.01, 0)];
      const moved = [next.position[0] - now.position[0], next.position[2] - now.position[2]] as const;
      const along = moved[0] * Math.sin(now.heading) + moved[1] * Math.cos(now.heading);
      expect(along).toBeGreaterThan(0);
    }
  });
});
