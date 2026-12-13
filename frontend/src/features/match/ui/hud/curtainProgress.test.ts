import { describe, expect, it } from "vitest";
import { advanceCurtain, FILES_SHARE, fileFraction, PREPARING_SHARE, type CurtainSample } from "./curtainProgress";

const sample = (loaded: number, total: number, active = true, ready = false): CurtainSample => ({
  files: { loaded, total },
  active,
  ready,
});

describe("the loading curtain's progress", () => {
  it("counts only the files requested since the curtain went up", () => {
    expect(fileFraction({ loaded: 10, total: 10 }, 10)).toBe(0);
    expect(fileFraction({ loaded: 12, total: 14 }, 10)).toBe(0.5);
    expect(fileFraction({ loaded: 14, total: 14 }, 10)).toBe(1);
  });

  it("follows the files up to their share of the bar", () => {
    expect(advanceCurtain(0, sample(5, 10), 0, 0)).toBeCloseTo(FILES_SHARE / 2);
    expect(advanceCurtain(0, sample(10, 10, false), 0, 0)).toBeCloseTo(FILES_SHARE);
  });

  it("never goes back when a lazily loaded batch grows the total", () => {
    // Drei's own `progress` would read 100% and then 0% here; the bar holds instead.
    const firstBatch = advanceCurtain(0, sample(10, 10, false), 0, 0);
    const secondBatch = advanceCurtain(firstBatch, sample(10, 40), 0, 100);
    expect(secondBatch).toBeGreaterThanOrEqual(firstBatch);
  });

  it("stays monotonic over a run of batches and idle gaps", () => {
    const run = [
      sample(0, 0, false),
      sample(0, 8),
      sample(8, 8, false),
      sample(8, 30),
      sample(20, 30),
      sample(30, 30, false),
      sample(30, 31),
      sample(31, 31, false),
    ];
    let bar = 0;
    for (const step of run) {
      const next = advanceCurtain(bar, step, 0, 250);
      expect(next).toBeGreaterThanOrEqual(bar);
      bar = next;
    }
  });

  it("creeps while nothing can be measured, but stops short of full", () => {
    const after = advanceCurtain(FILES_SHARE, sample(10, 10, false), 0, 2000);
    expect(after).toBeGreaterThan(FILES_SHARE);
    expect(advanceCurtain(0.9, sample(10, 10, false), 0, 60_000)).toBeLessThanOrEqual(PREPARING_SHARE);
    expect(advanceCurtain(PREPARING_SHARE, sample(10, 10, false), 0, 60_000)).toBeLessThan(1);
  });

  it("fills only when the curtain lifts", () => {
    expect(advanceCurtain(0.3, sample(1, 10, true, true), 0, 0)).toBe(1);
  });
});
