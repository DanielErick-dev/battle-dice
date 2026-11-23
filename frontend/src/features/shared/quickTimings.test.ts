import { describe, expect, it } from "vitest";
import { DEFAULT_TIMINGS, quickTimings } from "./config";

describe("fast pace", () => {
  it("shortens the waits between beats and leaves effect-timed animations alone", () => {
    const quick = quickTimings(DEFAULT_TIMINGS);
    expect(quick.noticeMs).toBeLessThan(DEFAULT_TIMINGS.noticeMs);
    expect(quick.stepMs).toBeLessThan(DEFAULT_TIMINGS.stepMs);
    expect(quick.tideMs).toBe(DEFAULT_TIMINGS.tideMs);
    expect(quick.vialThrowMs).toBe(DEFAULT_TIMINGS.vialThrowMs);
  });
});
