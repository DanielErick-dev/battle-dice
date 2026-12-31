import { Document } from "@gltf-transform/core";
import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { refitted } from "./pose.mjs";

const Z = new Vector3(0, 0, 1);
const about = (axis, degrees) => new Quaternion().setFromAxisAngle(axis, (degrees * Math.PI) / 180);

/** Hips, a trunk over them turned `lean`, and an arm hanging `drop` degrees under level, rolled about its own length. */
function rig({ drop, roll = 0, lean = 0, hips = 1 }) {
  const document = new Document();
  const node = (name, at, turn = new Quaternion()) =>
    document.createNode(name).setTranslation(at).setRotation(turn.toArray());
  const hand = node("LeftHand", [0, 1, 0]);
  const fore = node("LeftForeArm", [0, 1, 0]).addChild(hand);
  // Bones run along their own y: level is a quarter turn from upright.
  const arm = node("LeftArm", [0, 0.5, 0], about(Z, -90 - drop).multiply(about(new Vector3(0, 1, 0), roll))).addChild(
    fore,
  );
  const spine = node("Spine", [0, 0.2, 0], about(Z, lean)).addChild(arm);
  const root = node("Hips", [0, hips, 0]).addChild(spine);
  document.createScene().addChild(root);
  return document;
}
const still = (bone, turn) => ({ bone, path: "rotation", times: [0], values: turn.toArray(), size: 4 });
const turnOf = (channels, bone) =>
  new Quaternion().fromArray(channels.find((channel) => channel.bone === bone && channel.path === "rotation").values);
const armWay = (channels) =>
  new Vector3(0, 1, 0).applyQuaternion(turnOf(channels, "Spine").multiply(turnOf(channels, "LeftArm")));

describe("a clip made on a body modelled in another stance", () => {
  const upright = [still("Spine", new Quaternion()), still("LeftArm", about(Z, -30))];

  it("points the limbs where the lender's go, however far down or rolled they rest", () => {
    const fitted = refitted(upright, rig({ drop: 10 }), rig({ drop: 50, roll: 120 }), { hipsScale: null });
    expect(armWay(fitted).distanceTo(armWay(upright))).toBeLessThan(1e-6);
  });

  it("turns the trunk as far from its own rest as the lender's from theirs", () => {
    const bowed = [still("Spine", about(Z, 25))];
    const fitted = refitted(bowed, rig({ drop: 10, lean: 5 }), rig({ drop: 10, lean: -8 }), { hipsScale: null });
    expect(turnOf(fitted, "Spine").angleTo(about(Z, 12))).toBeLessThan(1e-6);
  });

  it("moves the hips by the bodies' heights, or not at all", () => {
    const hips = { bone: "Hips", path: "translation", times: [0], values: [0, 0.5, 0], size: 3 };
    const [lender, own] = [rig({ drop: 10 }), rig({ drop: 10, hips: 2 })];
    const moved = refitted([...upright, hips], lender, own, { hipsScale: 2 }).find(
      ({ path }) => path === "translation",
    );
    expect(moved.values).toEqual([0, 1, 0]);
    const kept = refitted([...upright, hips], lender, own, { hipsScale: null });
    expect(kept.some(({ path }) => path === "translation")).toBe(false);
  });
});
