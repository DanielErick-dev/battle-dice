import { Document } from "@gltf-transform/core";
import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { rerolled } from "./pose.mjs";

const Y = new Vector3(0, 1, 0);
const roll = (degrees) => new Quaternion().setFromAxisAngle(Y, (degrees * Math.PI) / 180);
const rounded = (q) => q.toArray().map((value) => Math.round(Math.abs(value) * 1e4) / 1e4);

/** Two bones end to end, each rolled about its own length. */
function rig(upper, lower) {
  const document = new Document();
  const child = document
    .createNode("Lower")
    .setTranslation([0, 1, 0])
    .setRotation(roll(lower - upper).toArray());
  document.createNode("Upper").setRotation(roll(upper).toArray()).addChild(child);
  return document;
}
const bend = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.7);
const clip = (bone, rotation) => ({ bone, path: "rotation", times: [0], values: rotation.toArray(), size: 4 });

describe("a clip from a rig whose bones are rolled differently", () => {
  it("keeps where every bone points and takes the body's own roll", () => {
    const channels = [clip("Upper", bend), clip("Lower", bend)];
    const [upper, lower] = rerolled(channels, rig(0, 0), rig(170, -90)).map(({ values }) =>
      new Quaternion().fromArray(values),
    );
    expect(rounded(upper)).toEqual(rounded(bend.clone().multiply(roll(170))));
    const world = upper.clone().multiply(lower);
    expect(rounded(world)).toEqual(rounded(bend.clone().multiply(bend).multiply(roll(-90))));
  });

  it("leaves rigs of the same kind alone, whatever small roll their poses have", () => {
    const channels = [clip("Upper", bend), clip("Lower", bend)];
    expect(rerolled(channels, rig(0, 0), rig(20, 30))).toBe(channels);
  });
});
