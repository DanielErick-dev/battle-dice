import { describe, expect, it } from "vitest";
import { columnGeometries, flutedRadius } from "./columnGeometry";

describe("a fluted shaft", () => {
  it("is cut deepest in the middle of a flute and keeps a ridge between two", () => {
    expect(flutedRadius(0.5 / 20, 0.5)).toBeLessThan(flutedRadius(0, 0.5));
    expect(flutedRadius(0, 0.5)).toBeCloseTo(flutedRadius(1 / 20, 0.5));
  });

  it("is round at both ends and slimmer at the top", () => {
    for (const up of [0, 1]) expect(flutedRadius(0.5 / 20, up)).toBeCloseTo(flutedRadius(0, up));
    expect(flutedRadius(0, 1)).toBeLessThan(flutedRadius(0, 0));
  });
});

describe("a column", () => {
  it("stands on the floor as tall as asked", () => {
    const { marble } = columnGeometries(2, 0.1);
    marble.computeBoundingBox();
    expect(marble.boundingBox!.min.y).toBeCloseTo(0);
    expect(marble.boundingBox!.max.y).toBeCloseTo(2, 1);
  });
});
