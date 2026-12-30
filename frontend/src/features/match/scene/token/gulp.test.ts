import { describe, expect, it } from "vitest";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { FROG_BITE_SECONDS } from "@/features/characters/morwen/beastTiming";
import { stepGulp, type Gulp, type GulpSignal } from "./gulp";

const at: Vec3 = [1, 0, 1];
const mouth: Vec3 = [3, 1.2, 1];
const entering: GulpSignal = { phase: "in", mouth };

describe("being swallowed by the frog", () => {
  it("leaves everyone else alone", () => {
    expect(stepGulp(null, null, at, 5)).toEqual({ gulp: null, offset: [0, 0, 0], pitch: 0, through: 1 });
  });

  it("goes into the mouth without ever passing it, shrinking until the jaws close", () => {
    let gulp: Gulp | null = null;
    let last = { x: 0, through: 1 };
    for (let now = 0; now < FROG_BITE_SECONDS; now += 1 / 60) {
      const step = stepGulp(gulp, entering, at, now);
      gulp = step.gulp;
      expect(step.offset[0]).toBeGreaterThanOrEqual(last.x);
      expect(step.offset[0]).toBeLessThanOrEqual(2);
      expect(step.through).toBeLessThanOrEqual(last.through);
      expect(step.through).toBeGreaterThan(0);
      last = { x: step.offset[0], through: step.through };
    }
    const shut = stepGulp(gulp, entering, at, FROG_BITE_SECONDS + 0.01);
    expect(shut.through).toBe(0);
    expect(shut.offset).toEqual([2, 1.2, 0]);
  });

  it("stays inside while held, even when it was swallowed out of sight", () => {
    expect(stepGulp(null, { phase: "held", mouth }, at, 3)).toMatchObject({ through: 0, gulp: { stage: "inside" } });
  });

  it("comes back out of the mouth, and is itself again", () => {
    const { gulp } = stepGulp(null, { phase: "held", mouth }, at, 3);
    const first = stepGulp(gulp, null, at, 4);
    expect(first.offset[0]).toBeCloseTo(2);
    expect(first.through).toBeGreaterThan(0);
    const later = stepGulp(first.gulp, null, at, 4.3);
    expect(later.offset[0]).toBeLessThan(first.offset[0]);
    expect(stepGulp(later.gulp, null, at, 5)).toEqual({ gulp: null, offset: [0, 0, 0], pitch: 0, through: 1 });
  });
});
