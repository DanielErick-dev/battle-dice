// Long hair down the back: Meshy ties its middle to the arms and the spine it lies on. Parted from the body and hung
// whole on its own chain of bones, renamed as the game's springs look for them (strands.ts).
import { bindPlace, weldedTo } from "./hair.mjs";
import { cutApart, thinnestParting } from "./parting.mjs";

const NOT_HAIR = /Arm|Hand|Shoulder|Spine|Hips|Leg/;
/** Share of the figure's height over which the fall blends into the head it grows from. */
const FADE = 0.04;

/** Shares of the two `stops` (falling heights) around `height`: [[stop, share], ...]. */
export function amongStops(stops, height) {
  if (height >= stops[0]) return [[0, 1]];
  const last = stops.length - 1;
  if (height <= stops[last]) return [[last, 1]];
  const below = stops.findIndex((stop) => stop < height);
  const share = (stops[below - 1] - height) / (stops[below - 1] - stops[below]);
  return [
    [below - 1, 1 - share],
    [below, share],
  ];
}

/** `chain`: the hair's bones from the head down; `below`: where the fall leaves the head, a share of the figure's height. */
export function hangHair({ chain, below }) {
  return (document) => {
    const root = document.getRoot();
    const skin = root.listSkins()[0];
    const joints = skin.listJoints();
    const names = joints.map((joint) => joint.getName());
    const links = chain.map((name) => names.indexOf(name));
    links.forEach((joint, link) => joints[joint].setName(`Hair_0_${link}`));
    const matrices = skin.getInverseBindMatrices().getArray();
    const stops = links.map((joint) => bindPlace(matrices, joint)[1]);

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
      const [held, shares] = [bones.getElement(vertex, []), weights.getElement(vertex, [])];
      return held.map((joint, slot) => [joint, shares[slot]]);
    };
    const on = (vertex, test) => heldBy(vertex).reduce((sum, [joint, weight]) => sum + (test(joint) ? weight : 0), 0);

    const same = weldedTo(places);
    const edges = [];
    for (let at = 0; at < indices.length; at += 3)
      for (let corner = 0; corner < 3; corner++) {
        const [a, b] = [same[indices[at + corner]], same[indices[at + ((corner + 1) % 3)]]];
        if (a < b && height(a) < below && height(b) < below) edges.push([a, b]);
      }
    const side = new Int8Array(count);
    for (let vertex = 0; vertex < count; vertex++) {
      if (height(vertex) >= below) continue;
      if (on(vertex, (joint) => NOT_HAIR.test(names[joint])) > 0.97) side[vertex] = -1;
      else if (on(vertex, (joint) => links.includes(joint)) > 0.45) side[vertex] = 1;
    }
    const hair = thinnestParting(
      count,
      edges,
      (vertex) => side[vertex] === 1,
      (vertex) => side[vertex] === -1,
    );

    const nextJoints = new Uint16Array(count * 4);
    const nextWeights = new Float32Array(count * 4);
    let hung = 0;
    for (let vertex = 0; vertex < count; vertex++) {
      let held = heldBy(vertex);
      if (hair[same[vertex]] === 1) {
        hung++;
        const share = Math.min(1, Math.max(0, (below - height(vertex)) / FADE));
        const fall = amongStops(stops, places[vertex * 3 + 1]).map(([stop, weight]) => [links[stop], weight * share]);
        const [first = [0, 0], second = [0, 0]] = held.sort((a, b) => b[1] - a[1]);
        const rest = first[1] + second[1] || 1;
        held = [...fall, [first[0], (first[1] / rest) * (1 - share)], [second[0], (second[1] / rest) * (1 - share)]];
      }
      held.forEach(([joint, weight], slot) => {
        nextJoints[vertex * 4 + slot] = joint;
        nextWeights[vertex * 4 + slot] = Math.min(1, weight);
      });
    }
    bones.setArray(nextJoints);
    weights.setNormalized(false).setArray(nextWeights);
    const cut = cutApart(primitive, same, hair, (vertex) => height(vertex) > below - FADE);
    console.log(`  ${hung} vertices of hair hung on its own bones, ${cut} faces cut`);
  };
}
