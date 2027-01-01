import { describe, expect, it } from "vitest";
import { BEAST_MS, FLEE_HOPS } from "./beastTiming";
import { frogFlight } from "./frogFlight";

const SECONDS = BEAST_MS.flee / 1000;
const frames = Array.from({ length: 261 }, (_, index) => frogFlight((SECONDS * index) / 260));

describe("the burning frog's flight", () => {
  it("leaves from where it was and is there as the scene moves on", () => {
    expect(frogFlight(0)).toMatchObject({ hop: -1, along: 0, lift: 0 });
    expect(frogFlight(SECONDS)).toEqual({ hop: FLEE_HOPS, along: 1, lift: 0, pitch: 0, crouch: 0 });
  });

  it("never goes back nor jumps ahead between two frames", () => {
    for (const [index, { along }] of frames.entries()) {
      const before = frames[index - 1]?.along ?? 0;
      expect(along).toBeGreaterThanOrEqual(before);
      expect(along - before).toBeLessThan(0.02);
    }
  });

  it("touches the ground between hops, and only there", () => {
    const peaks = frames.filter(({ lift }, index) => lift > 0.98 && (frames[index - 1]?.lift ?? 0) <= 0.98);
    expect(peaks).toHaveLength(FLEE_HOPS);
    for (const { lift, crouch } of frames) if (crouch > 0) expect(lift).toBe(0);
  });
});
