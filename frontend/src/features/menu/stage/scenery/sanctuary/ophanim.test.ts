import { describe, expect, it } from "vitest";
import { doveAt, gazeAt, openedAt, partedAt, wheelAt, WHEELS } from "./ophanim";

/** How far the wheels stand behind him. */
const BEHIND = 0.95;

describe("the wheels behind Seraphiel", () => {
  it("lie flat with their eyes shut until he lands", () => {
    expect(wheelAt(1, 7, null).slice(0, 2)).toEqual([expect.closeTo(0), expect.closeTo(0)]);
    expect(gazeAt(null)).toBe(0);
    expect(openedAt(3)).toBe(1);
    expect(gazeAt(3)).toBe(1);
  });

  it("never swing forward into him", () => {
    WHEELS.forEach(({ radius, lean }) => expect(radius * Math.sin(Math.abs(lean)) * Math.SQRT2).toBeLessThan(BEHIND));
  });

  it("start turning from where they were", () => {
    expect(wheelAt(0, 4, 0)[2]).toBeCloseTo(wheelAt(0, 4, null)[2]);
  });

  it("part the clouds, which come back", () => {
    expect(partedAt(0.4)).toBeGreaterThan(0.5);
    expect(partedAt(20)).toBeLessThan(0.01);
  });

  it("send the doves up and home again", () => {
    expect(doveAt(null, 0)).toBeNull();
    expect(doveAt(4, 1)).toBeGreaterThan(0.3);
    expect(doveAt(20, 3)).toBeNull();
  });
});
