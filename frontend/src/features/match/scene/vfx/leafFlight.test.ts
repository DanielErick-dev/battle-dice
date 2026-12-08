import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { leafFlight } from "./leafFlight";

describe("a leaf kicked up by a footfall", () => {
  it("is thrown up and out, then drifts back down to the ground and stays there", () => {
    const velocity = new Vector3(1, 2, 0);
    const early = leafFlight(velocity, 0.3, new Vector3());
    const late = leafFlight(velocity, 1.4, new Vector3());
    expect(early.y).toBeGreaterThan(0.2);
    expect(late.y).toBeLessThan(early.y);
    expect(late.y).toBeGreaterThanOrEqual(-0.02);
    expect(Math.abs(late.x)).toBeGreaterThan(0.2);
  });
});
