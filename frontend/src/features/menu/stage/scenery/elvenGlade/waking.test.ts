import { describe, expect, it } from "vitest";
import { bloomAt, sapAt, stagClip } from "./waking";

describe("the glade waking to her shot", () => {
  it("has the stag graze, look up, bow, and stand watch", () => {
    expect([null, 0, 3, 9].map(stagClip)).toEqual(["graze", "watch", "bow", "watch"]);
  });

  it("lights the sap at the shot, then lets it settle above where it was", () => {
    expect(sapAt(0)).toBeCloseTo(sapAt(null));
    expect(sapAt(0.9)).toBeGreaterThan(1.2);
    expect(sapAt(20)).toBeGreaterThan(sapAt(null));
    expect(sapAt(20)).toBeLessThan(0.7);
  });

  it("opens the flowers from her feet outwards, and keeps them open", () => {
    expect(bloomAt(null, 0)).toBe(0);
    expect(bloomAt(1.4, 0.1)).toBeGreaterThan(bloomAt(1.4, 0.4));
    expect(bloomAt(30, 1)).toBe(1);
  });
});
