import { describe, expect, it } from "vitest";
import { dovesAt, ivyAt, weighing } from "./weighing";

const widest = (from: number, since: number | null) =>
  Math.max(...Array.from({ length: 400 }, (_, i) => Math.abs(weighing(from + i / 40, since && since + i / 40).tilt)));

describe("the great scale", () => {
  it("breathes gently at rest", () => {
    expect(widest(0, null)).toBeGreaterThan(0.03);
    expect(widest(0, null)).toBeLessThan(0.08);
  });

  it("swings wide when the ground shakes, then settles", () => {
    expect(widest(0, 0.001)).toBeGreaterThan(0.17);
    expect(widest(0, 20)).toBeLessThan(0.08);
  });

  it("starts swinging from where it was", () => {
    expect(weighing(3, 0).tilt).toBeCloseTo(weighing(3, null).tilt);
  });
});

describe("what lives on her columns", () => {
  it("sits still until they stand, flies, and comes back", () => {
    expect(dovesAt(null, 0)).toBeNull();
    expect(dovesAt(0.5, 0)).toBeNull();
    expect(dovesAt(3, 0)).toBeGreaterThan(0);
    expect(dovesAt(20, 0)).toBeNull();
  });

  it("grows ivy to the very top", () => {
    expect(ivyAt(null)).toBe(0);
    expect(ivyAt(30)).toBeGreaterThan(1);
  });
});
