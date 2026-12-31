#!/usr/bin/env node
// Meshy sometimes finds all five fingers but names them wrong and leaves three without a middle joint: puts an export right.
// Usage: name-fingers.mjs <in.glb> <out.glb> (see docs/assets.md)
import { Matrix4, Quaternion } from "three";
import { createIO } from "../gltf/io.mjs";
import { bindPlace } from "./hair.mjs";
import { sortFingers, splitShare } from "./fingers.mjs";

const [, , source, target] = process.argv;
if (!target) {
  console.error("Usage: name-fingers.mjs <in.glb> <out.glb>");
  process.exit(1);
}
const io = await createIO();
const document = await io.read(source);
const root = document.getRoot();
const skin = root.listSkins()[0];
const inverse = skin.getInverseBindMatrices();
const placeOf = (node) => bindPlace(inverse.getArray(), skin.listJoints().indexOf(node));

for (const side of ["Left", "Right"]) {
  const hand = skin.listJoints().find((joint) => joint.getName() === `mixamorig:${side}Hand`);
  const { index, thumb, others } = sortFingers(hand, placeOf);
  // Out of the way first, or two bones would share a name for a moment.
  hand.listChildren().forEach((palm, order) => {
    palm.setName(`mixamorig:${side}Palm${order}`);
    straighten(hand, palm);
  });
  const named = (finger, joints) =>
    joints.forEach((joint, order) => joint.setName(`mixamorig:${side}Hand${finger}${order + 1}`));
  named("Index", index);
  named("Thumb", thumb);
  others.forEach(([knuckle, tip], order) =>
    named(["Middle", "Ring", "Pinky"][order], [knuckle, bend(knuckle, tip), tip]),
  );
}
await io.write(target, document);

/** Hangs a finger on the hand itself, as every other rig has it, its palm bone held still beside it. */
function straighten(hand, palm) {
  const channels = root.listAnimations().flatMap((animation) => animation.listChannels());
  channels.filter((channel) => channel.getTargetNode() === palm).forEach((channel) => channel.dispose());
  const turn = new Quaternion(...palm.getRotation());
  for (const finger of palm.listChildren()) {
    const place = new Matrix4().fromArray(palm.getMatrix()).multiply(new Matrix4().fromArray(finger.getMatrix()));
    hand.addChild(finger.setMatrix(place.toArray()));
    for (const channel of channels) {
      if (channel.isDisposed() || channel.getTargetNode() !== finger) continue;
      if (channel.getTargetPath() !== "rotation") channel.dispose();
      else {
        const keys = channel.getSampler().getOutput();
        for (let at = 0; at < keys.getCount(); at++)
          keys.setElement(at, new Quaternion(...keys.getElement(at, [])).premultiply(turn).toArray());
      }
    }
  }
}

/** A joint halfway from a knuckle to the last one, taking over what of the finger lies past it. */
function bend(knuckle, tip) {
  const joints = skin.listJoints();
  const matrices = inverse.getArray();
  const from = joints.indexOf(knuckle);
  const half = tip.getTranslation().map((value) => value / 2);
  const [start, end] = [placeOf(knuckle), placeOf(tip)];
  const joint = document.createNode("bend").setTranslation(half);
  knuckle.removeChild(tip).addChild(joint);
  joint.addChild(tip.setTranslation(half));
  for (const channel of root.listAnimations().flatMap((animation) => animation.listChannels()))
    if (channel.getTargetNode() === tip && channel.getTargetPath() === "translation") channel.dispose();
  const bind = matrices.slice(from * 16, from * 16 + 16);
  for (const axis of [0, 1, 2]) bind[12 + axis] -= half[axis];
  skin.addJoint(joint);
  inverse.setArray(Float32Array.from([...matrices, ...bind]));

  for (const primitive of root.listMeshes().flatMap((mesh) => mesh.listPrimitives())) {
    const [position, bones, weights] = ["POSITION", "JOINTS_0", "WEIGHTS_0"].map((name) =>
      primitive.getAttribute(name),
    );
    for (let vertex = 0; vertex < position.getCount(); vertex++) {
      const [held, shares] = [bones.getElement(vertex, []), weights.getElement(vertex, [])];
      const slot = held.findIndex((bone, at) => bone === from && shares[at] > 0);
      if (slot < 0) continue;
      const past = shares[slot] * splitShare(position.getElement(vertex, []), start, end);
      if (past === 0) continue;
      // The new share takes the weakest slot, whose own goes to the knuckle.
      const weakest = shares.reduce(
        (least, share, at) => (at !== slot && (least < 0 || share < shares[least]) ? at : least),
        -1,
      );
      shares[slot] += shares[weakest] - past;
      [held[weakest], shares[weakest]] = [joints.length, past];
      bones.setElement(vertex, held);
      weights.setElement(vertex, shares);
    }
  }
  return joint;
}
