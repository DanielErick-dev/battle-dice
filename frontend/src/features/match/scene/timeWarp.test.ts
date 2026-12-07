import { describe, expect, it } from "vitest";
import { createTimeWarp, HIT_STOP_RATE, hitStop, hitStopSeconds, warpDelta } from "./timeWarp";

describe("timeWarp", () => {
  it("runs at real time by default", () => {
    expect(warpDelta(createTimeWarp(), 0.016, 1)).toBeCloseTo(0.016);
  });

  it("eases towards a new speed within a fraction of a second", () => {
    const warp = createTimeWarp();
    const first = warpDelta(warp, 0.016, 2);
    expect(first).toBeGreaterThan(0.016);
    expect(first).toBeLessThan(0.032);
    for (let frame = 0; frame < 30; frame++) warpDelta(warp, 0.016, 2);
    expect(warp.rate).toBeCloseTo(2, 2);
  });

  it("stops only for hard hits, for a few dozen milliseconds", () => {
    expect(hitStopSeconds(0.3)).toBe(0);
    expect(hitStopSeconds(0.5)).toBeGreaterThan(0.04);
    expect(hitStopSeconds(1)).toBeLessThanOrEqual(0.08);
    expect(hitStopSeconds(3)).toBe(hitStopSeconds(1));
  });

  it("crawls through a hit-stop, then carries on at full speed", () => {
    const warp = createTimeWarp();
    hitStop(warp, 1);
    expect(warpDelta(warp, 0.016, 1)).toBeCloseTo(0.016 * HIT_STOP_RATE);
    let frames = 1;
    for (; warp.stopLeft > 0; frames++) warpDelta(warp, 0.016, 1);
    expect(frames * 0.016).toBeGreaterThanOrEqual(hitStopSeconds(1));
    expect(warpDelta(warp, 0.016, 1)).toBeCloseTo(0.016);
  });

  it("a frame straddling the stop's end runs the rest at speed", () => {
    const warp = createTimeWarp();
    warp.stopLeft = 0.01;
    expect(warpDelta(warp, 0.016, 1)).toBeCloseTo(0.006 + 0.01 * HIT_STOP_RATE);
  });
});
