import { Object3D, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { reachLimb } from "./reachLimb";

/** A leg hanging from a turned and scaled body, its knee a little bent. */
function leg() {
  const body = new Object3D();
  body.position.set(3, 1, -2);
  body.rotation.set(1.2, 0.7, -0.3);
  body.scale.setScalar(1.7);
  const [upper, lower, foot] = [new Object3D(), new Object3D(), new Object3D()];
  body.add(upper.add(lower.add(foot)));
  lower.position.set(0, -0.5, 0);
  lower.rotation.x = 0.2;
  foot.position.set(0, -0.45, 0);
  body.updateWorldMatrix(true, true);
  return { upper, lower, foot, hip: upper.getWorldPosition(new Vector3()) };
}
const at = (node: Object3D) => node.getWorldPosition(new Vector3());

describe("reachLimb", () => {
  it.each([
    [0.9, 0.3, 0.4],
    [-0.5, 0.8, -0.7],
    [0.1, -1.2, 0.2],
  ])("brings the tip to a target within reach (%f, %f, %f)", (...offset) => {
    const { upper, lower, foot, hip } = leg();
    const target = hip.clone().add(new Vector3(...offset));
    reachLimb(upper, lower, foot, target, 1);
    expect(at(foot).distanceTo(target)).toBeLessThan(1e-3);
    expect(at(upper).distanceTo(hip)).toBeLessThan(1e-6);
  });

  it("stretches straight towards one too far off", () => {
    const { upper, lower, foot, hip } = leg();
    const way = new Vector3(1, 0.2, 0.5).normalize();
    reachLimb(upper, lower, foot, hip.clone().addScaledVector(way, 9), 1);
    expect(at(foot).sub(hip).normalize().dot(way)).toBeCloseTo(1, 4);
    expect(at(foot).distanceTo(hip)).toBeLessThan(0.95 * 1.7);
  });

  it("goes only its share of the way, and nowhere with none", () => {
    const { upper, lower, foot, hip } = leg();
    const start = at(foot);
    const target = hip.clone().add(new Vector3(0.9, 0.3, 0.4));
    reachLimb(upper, lower, foot, target, 0);
    expect(at(foot).distanceTo(start)).toBe(0);
    reachLimb(upper, lower, foot, target, 0.5);
    expect(at(foot).distanceTo(start.clone().lerp(target, 0.5))).toBeLessThan(0.05);
  });
});
