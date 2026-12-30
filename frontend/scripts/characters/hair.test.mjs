import { describe, expect, it } from "vitest";
import { handOver, hsl, toSegment } from "./hair.mjs";

describe("hair", () => {
  it("reads a colour the way the manifest describes hair", () => {
    expect(hsl(255, 0, 0)).toEqual({ hue: 0, saturation: 1, light: 0.5 });
    expect(hsl(0, 0, 255).hue).toBe(240);
    expect(hsl(128, 128, 128).saturation).toBe(0);
  });

  it("measures how far a strand hangs from the arm, past its ends too", () => {
    expect(toSegment([1, 2, 0], [0, 0, 0], [4, 0, 0])).toBeCloseTo(2);
    expect(toSegment([7, 4, 0], [0, 0, 0], [4, 0, 0])).toBeCloseTo(5);
    expect(toSegment([0, 3, 0], [0, 0, 0], [0, 0, 0])).toBeCloseTo(3);
  });

  it("hands the arm's weight to the keeper, keeping each vertex's total", () => {
    const skin = { joints: [5, 1, 0, 0, 5, 6, 7, 8], weights: [0.6, 0.4, 0, 0, 0.4, 0.3, 0.2, 0.1] };
    handOver(skin, new Set([5]), [1, 0.5], [1, 2]);
    expect(skin.weights.slice(0, 4)).toEqual([0, 1, 0, 0]);
    expect(skin.weights.slice(4).reduce((sum, weight) => sum + weight, 0)).toBeCloseTo(1);
    const kept = skin.joints.slice(4).indexOf(2);
    expect(skin.weights[4 + kept]).toBeCloseTo(0.3);
    expect(skin.weights[4]).toBeCloseTo(0.2);
  });

  it("leaves a vertex alone when none of it was asked for", () => {
    const skin = { joints: [5, 1, 0, 0], weights: [0.6, 0.4, 0, 0] };
    handOver(skin, new Set([5]), [0], [1]);
    expect(skin.weights).toEqual([0.6, 0.4, 0, 0]);
  });
});
