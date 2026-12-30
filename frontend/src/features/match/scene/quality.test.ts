import { describe, expect, it } from "vitest";
import { firstStep, judgeQuality, QUALITY_STEPS, shadowExtentStep, shadowRadius, stepQuality } from "./quality";

describe("adaptive rendering quality", () => {
  it("drops one rung at a time and stops at the cheapest", () => {
    let step = firstStep("high");
    for (let drop = 0; drop < 10; drop++) step = stepQuality(step, 1, "high");
    expect(step).toBe(QUALITY_STEPS.length - 1);
  });

  it("climbs back, but never above what the chosen quality allows", () => {
    expect(stepQuality(2, -1, "high")).toBe(1);
    expect(stepQuality(0, -1, "high")).toBe(0);
    expect(stepQuality(QUALITY_STEPS.length - 1, -1, "low")).toBe(QUALITY_STEPS.length - 1);
  });

  it("gets cheaper down the rungs", () => {
    QUALITY_STEPS.slice(1).forEach((rung, index) => {
      const before = QUALITY_STEPS[index]!;
      expect(rung.multisampling).toBeLessThanOrEqual(before.multisampling);
      expect(rung.bloomLevels).toBeLessThanOrEqual(before.bloomLevels);
      expect(rung.godRays ?? 0).toBeLessThanOrEqual(before.godRays ?? 0);
      expect(rung.shadowSoftness).toBeLessThanOrEqual(before.shadowSoftness);
      expect(rung.atmosphereOctaves).toBeLessThanOrEqual(before.atmosphereOctaves);
      if (rung.depthOfField) expect(before.depthOfField).toBe(true);
    });
  });

  it("softens shadows under the moon and the rain, never below a hard edge", () => {
    expect(shadowRadius(3, 0, 0)).toBeGreaterThan(shadowRadius(3, 1, 0));
    expect(shadowRadius(3, 1, 1)).toBeGreaterThan(shadowRadius(3, 1, 0));
    expect(shadowRadius(1, 1, 0)).toBe(1);
  });

  it("stops going back up to a rung that proved too heavy twice", () => {
    let state = { step: 0, failures: [] as readonly number[] };
    let changes = 0;
    for (let round = 0; round < 20; round++) {
      const next = judgeQuality(state, round % 2 === 0 ? "slow" : "fast", "high");
      if (next.step !== state.step) changes++;
      state = next;
    }
    expect(state.step).toBeGreaterThan(0);
    // Down, up and down for good, at each rung.
    expect(changes).toBeLessThanOrEqual(3 * (QUALITY_STEPS.length - 1));
    expect(judgeQuality({ step: 1, failures: [2] }, "fast", "high").step).toBe(1);
  });

  it("holds the shadow's reach while what it covers wavers", () => {
    const grown = shadowExtentStep(10, 12.1);
    expect(grown).toBe(14);
    expect(shadowExtentStep(grown, 11.9)).toBe(grown);
    expect(shadowExtentStep(grown, 12.1)).toBe(grown);
    expect(shadowExtentStep(grown, 6)).toBeLessThan(grown);
  });
});
