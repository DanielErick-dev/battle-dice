// Long hair down the back: Meshy ties its middle to the arms and the spine it lies on. Parted from the body and hung
// whole on its own chain of bones, renamed as the game's springs look for them (strands.ts).
import { bodyOf, edgesOf, holdAgain } from "./body.mjs";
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
    const body = bodyOf(document);
    const { skin, joints, names, primitive, places, count, indices, height, heldBy } = body;
    const links = chain.map((name) => names.indexOf(name));
    links.forEach((joint, link) => joints[joint].setName(`Hair_0_${link}`));
    const matrices = skin.getInverseBindMatrices().getArray();
    const stops = links.map((joint) => bindPlace(matrices, joint)[1]);

    const on = (vertex, test) => heldBy(vertex).reduce((sum, [joint, weight]) => sum + (test(joint) ? weight : 0), 0);

    const same = weldedTo(places);
    const edges = edgesOf(indices, same, (vertex) => height(vertex) < below);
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

    let hung = 0;
    holdAgain(body, (vertex) => {
      let held = heldBy(vertex);
      if (hair[same[vertex]] === 1) {
        hung++;
        const share = Math.min(1, Math.max(0, (below - height(vertex)) / FADE));
        const fall = amongStops(stops, places[vertex * 3 + 1]).map(([stop, weight]) => [links[stop], weight * share]);
        const [first = [0, 0], second = [0, 0]] = held.sort((a, b) => b[1] - a[1]);
        const rest = first[1] + second[1] || 1;
        held = [...fall, [first[0], (first[1] / rest) * (1 - share)], [second[0], (second[1] / rest) * (1 - share)]];
      }
      return held;
    });
    const cut = cutApart(primitive, same, hair, (vertex) => height(vertex) > below - FADE);
    console.log(`  ${hung} vertices of hair hung on its own bones, ${cut} faces cut`);
  };
}
