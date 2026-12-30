import { Ray, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { zoomAim } from "./zoomAim";

const figures = new Map([
  ["p1", new Vector3(0, 0, 0)],
  ["p2", new Vector3(6, 0, 0)],
]);
const towards = (x: number, y: number, z: number) => {
  const from = new Vector3(3, 12, 12);
  return new Ray(from, new Vector3(x, y, z).sub(from).normalize());
};

describe("zoomAim", () => {
  it("goes to the figure pointed at, wherever on its body", () => {
    expect(zoomAim(towards(6, 2.6, 0), figures, 0)).toEqual({ figure: "p2", at: new Vector3(6, 0, 0) });
    expect(zoomAim(towards(0, 0.4, 0), figures, 0)?.figure).toBe("p1");
  });

  it("goes to the ground under the pointer away from everyone", () => {
    const aim = zoomAim(towards(-8, 0, 3), figures, 0);
    expect(aim?.figure).toBeNull();
    expect(aim?.at.x).toBeCloseTo(-8);
  });

  it("stays put when pointing at the middle of the screen with the aim raised", () => {
    const aim = zoomAim(towards(-8, 2, 3), figures, 2);
    expect(aim?.at.x).toBeCloseTo(-8);
    expect(aim?.at.z).toBeCloseTo(3);
  });

  it("goes nowhere when pointing at the sky", () => {
    expect(zoomAim(new Ray(new Vector3(0, 5, 20), new Vector3(0, 1, 0)), figures, 0)).toBeNull();
  });
});
