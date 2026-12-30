// Wide sleeves: the remesh fuses them to the belt and the coat here and there, and Meshy's rig ties their tips to the
// legs, so a raised arm tears them. Parted at the thinnest bridges, then each side goes back to its own bones.
import { weldedTo } from "./hair.mjs";
import { cutApart, thinnestParting } from "./parting.mjs";

const ARM_BONE = /(Left|Right)(Shoulder|Arm|ForeArm|Hand)/;
/** Share of the figure's height over which the parting fades into Meshy's own weights, up at the armpit. */
const FADE = 0.05;

/** `held` ([joint, weight] pairs) moved by `share` onto the joints it `keeps`; the weights still add up to 1. */
export function handedTo(held, keeps, share) {
  const kept = held.reduce((sum, [joint, weight]) => sum + (keeps(joint) ? weight : 0), 0);
  if (kept <= 0) return held;
  return held.map(([joint, weight]) => [joint, weight * (1 - share) + (keeps(joint) ? (weight / kept) * share : 0)]);
}

/** `below`: the armpits, as a share of the figure's height; `body`: surely not sleeve this near the middle. */
export function freeSleeves({ below, body }) {
  return (document) => {
    const root = document.getRoot();
    const names = root
      .listSkins()[0]
      .listJoints()
      .map((joint) => joint.getName());
    const hips = names.findIndex((name) => name.endsWith("Hips"));
    const isArm = (joint) => ARM_BONE.test(names[joint]);
    const primitive = root.listMeshes()[0].listPrimitives()[0];
    const [position, bones, weights] = ["POSITION", "JOINTS_0", "WEIGHTS_0"].map((name) =>
      primitive.getAttribute(name),
    );
    const places = position.getArray();
    const count = position.getCount();
    const indices = primitive.getIndices().getArray();
    let tall = 0;
    for (let at = 1; at < places.length; at += 3) tall = Math.max(tall, places[at]);
    const height = (vertex) => places[vertex * 3 + 1] / tall;
    const heldBy = (vertex) => {
      const [joints, shares] = [bones.getElement(vertex, []), weights.getElement(vertex, [])];
      return joints.map((joint, slot) => [joint, shares[slot]]);
    };
    const armed = (vertex) => heldBy(vertex).reduce((sum, [joint, weight]) => sum + (isArm(joint) ? weight : 0), 0);

    const same = weldedTo(places);
    const links = [];
    for (let at = 0; at < indices.length; at += 3)
      for (let corner = 0; corner < 3; corner++) {
        const [a, b] = [same[indices[at + corner]], same[indices[at + ((corner + 1) % 3)]]];
        // Each edge belongs to two faces: taken from the one that runs it upwards.
        if (a < b && height(a) < below && height(b) < below) links.push([a, b]);
      }
    const hand = (vertex) =>
      heldBy(vertex).some(([joint, weight]) => weight > 0.5 && /ForeArm|Hand/.test(names[joint]));
    const surely = new Int8Array(count);
    for (let vertex = 0; vertex < count; vertex++) {
      if (height(vertex) >= below) continue;
      if (Math.abs(places[vertex * 3]) / tall < body || height(vertex) < 0.3) surely[vertex] = -1;
      else if (hand(vertex) && armed(vertex) > 0.97) surely[vertex] = 1;
    }
    const sleeve = thinnestParting(
      count,
      links,
      (vertex) => surely[vertex] === 1,
      (vertex) => surely[vertex] === -1,
    );

    const joints = new Uint16Array(count * 4);
    const held = new Float32Array(count * 4);
    let freed = 0;
    for (let vertex = 0; vertex < count; vertex++) {
      const share = Math.min(1, Math.max(0, (below - height(vertex)) / FADE));
      const isSleeve = sleeve[same[vertex]] === 1;
      const keeps = (joint) => isArm(joint) === isSleeve;
      const before = heldBy(vertex);
      let now = handedTo(before, keeps, share);
      if (share > 0 && !before.some(([joint, weight]) => weight > 0 && keeps(joint)))
        now = isSleeve
          ? before
          : [[hips, share], ...before.slice(0, 3).map(([joint, weight]) => [joint, weight * (1 - share)])];
      if (isSleeve) freed++;
      now.forEach(([joint, weight], slot) => {
        joints[vertex * 4 + slot] = joint;
        held[vertex * 4 + slot] = Math.min(1, weight);
      });
    }
    bones.setArray(joints);
    weights.setNormalized(false).setArray(held);
    // The bridges themselves go: they would stretch between the two.
    const cut = cutApart(primitive, same, sleeve, (vertex) => height(vertex) > below - FADE);
    console.log(`  ${freed} vertices of sleeve parted from the body, ${cut} faces cut`);
  };
}
