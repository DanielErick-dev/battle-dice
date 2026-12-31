import { describe, expect, it } from "vitest";
import { flownAt, reachFor, toolAt } from "./arms";
import { ARM, ARMS } from "./layout";

/** Where the wrist ends up with those joints. */
function wrist({ yaw, shoulder, elbow }: ReturnType<typeof reachFor>, base: { x: number; z: number }) {
  const out = ARM.upper * Math.sin(shoulder) + ARM.fore * Math.sin(shoulder + elbow);
  const up = ARM.upper * Math.cos(shoulder) + ARM.fore * Math.cos(shoulder + elbow);
  return [base.x + Math.sin(yaw) * out, ARM.shoulder + up, base.z + Math.cos(yaw) * out];
}

describe("the service arms", () => {
  it("bend so the wrist gets where it's sent", () => {
    for (const since of [-1, 0.9, 3, 8.2])
      ARMS.forEach((base) => {
        const { at } = toolAt(since, Math.sign(base.x));
        wrist(reachFor(at, base), base).forEach((value, axis) => expect(value).toBeCloseTo(at[axis]!, 4));
      });
  });

  it("lie slumped until the power's on, then work with pauses to move", () => {
    expect(toolAt(-1, 1)).toEqual({ at: [0.62, 0.2, 0.2], working: false });
    const working = Array.from({ length: 80 }, (_, index) => toolAt(3 + index / 10, -1).working);
    expect(new Set(working)).toEqual(new Set([true, false]));
  });

  it("move without jumping", () => {
    for (let since = 0; since < 14; since += 1 / 60) {
      const [a, b] = [toolAt(since, 1).at, toolAt(since + 1 / 60, 1).at];
      expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(0.05);
    }
  });

  it("sends the drones up one after another", () => {
    expect(flownAt(0, 0)).toBe(0);
    expect(flownAt(1.6, 0)).toBeGreaterThan(flownAt(1.6, 1));
    expect(flownAt(9, 2)).toBe(1);
  });
});
