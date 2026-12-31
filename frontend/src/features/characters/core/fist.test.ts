import { Bone, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { emptyFist, readFist } from "./fist";

/** A flat hand: fingers up +y, the thumb's side on +z. */
function hand(): Bone[] {
  const at = (x: number, y: number, z: number) => {
    const bone = new Bone();
    bone.position.set(x, y, z);
    return bone;
  };
  return [at(0, 0.1, 0.02), at(0, 0.04, 0), at(0, 0.1, -0.01), at(0, 0.04, 0), at(0, 0.1, -0.02)];
}

describe("a hand read off its finger joints", () => {
  it("tells the fingers, the thumb's side and the palm of either hand apart", () => {
    const fist = emptyFist();
    expect(readFist(hand(), fist)).toBe(true);
    expect(fist.fingers.distanceTo(new Vector3(0, 1, 0))).toBeLessThan(1e-6);
    expect(fist.thumb.distanceTo(new Vector3(0, 0, 1))).toBeLessThan(1e-6);
    // Right hand, fingers up and thumb towards +z: the palm looks at -x.
    expect(fist.palm.distanceTo(new Vector3(-1, 0, 0))).toBeLessThan(1e-6);
    readFist(hand(), fist, "Left");
    expect(fist.palm.x).toBeCloseTo(1);
  });

  it("follows the fingers as they close", () => {
    const [open, closed] = [emptyFist(), emptyFist()];
    readFist(hand(), open);
    const joints = hand();
    for (const index of [0, 2]) joints[index]!.rotation.z = Math.PI / 2;
    readFist(joints, closed);
    expect(open.grip.y).toBeCloseTo(0.12);
    expect(closed.grip.y).toBeCloseTo(0.1);
    expect(closed.grip.x).toBeCloseTo(-0.02);
  });

  it("gives up on a rig without fingers", () => {
    expect(readFist([], emptyFist())).toBe(false);
  });
});
