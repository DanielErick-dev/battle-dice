import { describe, expect, it } from "vitest";
import { coinAt, coinGlint } from "./coinToss";

const beats = { readySeconds: 0.5, flickSeconds: 1, catchSeconds: 2, showSeconds: 3, hideSeconds: 4 };

describe("his tossed coin", () => {
  it("goes from the thumb into the air, hides in the fist and lies on the open palm", () => {
    expect(coinAt(beats, 0.2)).toBeNull();
    expect(coinAt(beats, 0.9)).toEqual({ kind: "thumb", grown: 1 });
    expect(coinAt(beats, 1.5)).toEqual({ kind: "air", way: 0.5, grown: 1 });
    expect(coinAt(beats, 2.5)).toBeNull();
    expect(coinAt(beats, 3.5)).toEqual({ kind: "palm", grown: 1 });
    expect(coinAt(beats, 4)).toBeNull();
  });

  it("flashes at the top of its flight", () => {
    expect(coinGlint(beats, 1.5)).toBe(1);
    expect(coinGlint(beats, 1)).toBe(0);
  });
});
