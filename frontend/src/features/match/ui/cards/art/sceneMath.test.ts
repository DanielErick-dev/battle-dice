import { describe, expect, it } from "vitest";
import { hashString, hexToUnit, mulberry32 } from "./sceneMath";

describe("sceneMath", () => {
  it("hashes the same text to the same number and different texts apart", () => {
    expect(hashString("windStep")).toBe(hashString("windStep"));
    expect(hashString("windStep")).not.toBe(hashString("healingHerb"));
  });

  it("repeats its sequence for a seed and stays in [0, 1)", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 100; i++) {
      const value = a();
      expect(value).toBe(b());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("reads hex colours as 0–1 channels", () => {
    expect(hexToUnit("#ff0000")).toEqual([1, 0, 0]);
    expect(hexToUnit("#000000")).toEqual([0, 0, 0]);
    expect(hexToUnit("#3b82f6")).toEqual([0.231, 0.51, 0.965]);
  });
});
