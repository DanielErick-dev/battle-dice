import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { standoff } from "./standoff";

const prey = new Vector3(0, 0, 0);
const camera = new Vector3(0, 6, 10);

describe("standoff", () => {
  it("comes from the side the camera sees in profile, the one further back down the road", () => {
    expect(standoff(prey, camera, [-1, 0, 0.3], () => 0, 8).x).toBeCloseTo(-1, 1);
    expect(standoff(prey, camera, [1, 0, 0.3], () => undefined, 8).x).toBeCloseTo(1, 1);
  });

  it("keeps off the water", () => {
    const { x, onRoad } = standoff(prey, camera, [-1, 0, 0], (at) => (at < -2 ? null : 0), 8);
    expect(x).toBeGreaterThan(0.9);
    expect(onRoad).toBe(false);
  });

  it("takes the road with water all round", () => {
    const { z, onRoad } = standoff(prey, camera, [0, 0, -1], () => null, 8);
    expect(z).toBeCloseTo(-1);
    expect(onRoad).toBe(true);
  });
});
