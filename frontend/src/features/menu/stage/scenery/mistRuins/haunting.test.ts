import { describe, expect, it } from "vitest";
import { awakeAt, shadesAt } from "./haunting";

describe("the shadow gate", () => {
  it("sleeps, floods with light, then glows on", () => {
    expect(awakeAt(null)).toBe(0);
    expect(awakeAt(0.9)).toBeCloseTo(1);
    expect(awakeAt(20)).toBeGreaterThan(0.5);
    expect(awakeAt(20)).toBeLessThan(0.7);
  });

  it("lets the shades out unseen, and takes them back unseen", () => {
    expect(shadesAt(null).shown).toBe(0);
    let last = shadesAt(0);
    for (let since = 0.05; since < 30; since += 0.05) {
      const now = shadesAt(since);
      if (now.come < last.come) expect(last.shown).toBeLessThan(0.05);
      last = now;
    }
  });
});
