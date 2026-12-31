import { describe, expect, it } from "vitest";
import { DIAL_SECONDS, dialAt, handAt, HALTS_AT, strikeAt } from "./timeDial";

describe("Cronos's dial", () => {
  it("stops the hands dead when he halts time, at twelve", () => {
    expect(handAt("halt", HALTS_AT + 1)).toBe(handAt("halt", HALTS_AT));
    expect(Math.cos(handAt("halt", 2))).toBeCloseTo(1);
    expect(strikeAt("halt", HALTS_AT)).toBe(1);
    expect(strikeAt("halt", HALTS_AT - 0.1)).toBe(0);
  });

  it("runs backwards when he inverts it, forwards as he winds it", () => {
    expect(handAt("invert", 2)).toBeLessThan(handAt("invert", 1));
    expect(handAt("wind", 2)).toBeGreaterThan(handAt("wind", 1));
  });

  it("is gone before and after its time", () => {
    expect(dialAt(-0.1).size).toBe(0);
    expect(dialAt(DIAL_SECONDS).bright).toBeCloseTo(0);
    expect(dialAt(1).bright).toBe(1);
  });
});
