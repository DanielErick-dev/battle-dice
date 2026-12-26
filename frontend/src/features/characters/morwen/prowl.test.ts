import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { createProwler, prowl, turned } from "./prowl";

describe("prowl", () => {
  it("reaches its goal without passing it, then turns to what it watches", () => {
    const beast = createProwler();
    const goal = new Vector3(6, 0, 0);
    const watch = new Vector3(6, 0, 5);
    let frames = 0;
    while (prowl(beast, goal, watch, 9, 1 / 60)) {
      expect(beast.at.x).toBeLessThanOrEqual(6);
      if (++frames > 300) break;
    }
    expect(frames).toBeLessThan(200);
    for (let frame = 0; frame < 120; frame++) prowl(beast, goal, watch, 9, 1 / 60);
    expect(beast.yaw).toBeCloseTo(0, 1);
    expect(beast.pace).toBe(0);
  });

  it("turns the short way round", () => {
    expect(turned(3, -3, 1)).toBeGreaterThan(3);
  });
});
