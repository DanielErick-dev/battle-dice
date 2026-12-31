// Long hair Meshy gave no bones: parted from the body, it hangs on chains made here for the game's springs (strands.ts).
import sharp from "sharp";
import { between } from "./coat.mjs";
import { bindPlace, hsl, weldedTo } from "./hair.mjs";
import { cutApart, thinnestParting } from "./parting.mjs";

/**
 * How a falling lock is shared down a chain of `links` joints: [[link, share], ...], the link -1 being the head. `down`:
 * 0 at the first joint, 1 at the last, which only gives the one above its length.
 */
export function downChain(down, links) {
  return between((down * (links - 1) + 0.5) / (links - 1), links).map(([stop, share]) => [stop - 1, share]);
}

/** Held this much by a hand's bone, it is the hand: Meshy ties some hair beside it to it as well, but less. */
const HAND = 0.95;

const isSkin = ({ saturation, light }) => light > 0.5 && saturation < 0.75;

/**
 * `strands` chains of `links` joints side by side over `wide` (metres, from the middle), from `top` to `end`; `loose`:
 * the height under which the hair touches nothing, `free`: up to where it is parted from the shoulders; all heights are
 * shares of the figure's. `looks`: its colour;
 * `bare`: [{ beyond, across, ahead, below }], where nothing is hair, whatever its colour (straps, lips): between how far
 * from the middle, from how far ahead (metres) and up to which height.
 */
export function strandHair({ strands, links, wide, top, end, loose, free, bare, looks }) {
  return async (document) => {
    const root = document.getRoot();
    const skin = root.listSkins()[0];
    const joints = skin.listJoints();
    const inverse = skin.getInverseBindMatrices();
    const matrices = inverse.getArray();
    const head = joints.findIndex((joint) => /(^|:)Head$/.test(joint.getName()));
    const primitive = root.listMeshes()[0].listPrimitives()[0];
    const [position, bones, weights, uv] = ["POSITION", "JOINTS_0", "WEIGHTS_0", "TEXCOORD_0"].map((name) =>
      primitive.getAttribute(name),
    );
    const places = position.getArray();
    const count = position.getCount();
    const indices = primitive.getIndices().getArray();
    let tall = 0;
    for (let at = 1; at < places.length; at += 3) tall = Math.max(tall, places[at]);
    const height = (vertex) => places[vertex * 3 + 1] / tall;

    // Under `loose` every piece but the one standing on the floor and the arms is hair; over it, the colour tells.
    const same = weldedTo(places);
    const parent = Int32Array.from(same);
    const find = (vertex) => {
      while (parent[vertex] !== vertex) vertex = parent[vertex] = parent[parent[vertex]];
      return vertex;
    };
    for (let at = 0; at < indices.length; at += 3) {
      const corners = [indices[at], indices[at + 1], indices[at + 2]];
      if (corners.some((vertex) => height(vertex) > loose)) continue;
      parent[find(corners[1])] = find(corners[0]);
      parent[find(corners[2])] = find(corners[0]);
    }
    const body = new Set();
    const hands = new Set(joints.flatMap((joint, index) => (/Hand$/.test(joint.getName()) ? [index] : [])));
    for (let vertex = 0; vertex < count; vertex++) {
      const [held, shares] = [bones.getElement(vertex, []), weights.getElement(vertex, [])];
      const gripped = held.some((joint, slot) => hands.has(joint) && shares[slot] > HAND);
      if (height(vertex) < 0.02 || gripped) body.add(find(vertex));
    }
    const picture = primitive.getMaterial().getBaseColorTexture().getImage();
    const { data, info } = await sharp(picture).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    // Between `loose` and `free` locks and shoulders touch: parted where the bridges are thinnest.
    const seed = new Int8Array(count);
    for (let vertex = 0; vertex < count; vertex++) {
      const [u, v] = uv.getElement(vertex, []);
      const texel = (Math.floor(v * info.height) * info.width + Math.floor(u * info.width)) * 3;
      const colour = hsl(data[texel], data[texel + 1], data[texel + 2]);
      const own = looks(colour);
      const never = bare.some(
        ({ beyond = 0, across, ahead, below }) =>
          height(vertex) < below &&
          Math.abs(places[vertex * 3]) >= beyond &&
          Math.abs(places[vertex * 3]) < across &&
          places[vertex * 3 + 2] > ahead,
      );
      if (height(vertex) <= loose) seed[same[vertex]] = body.has(find(vertex)) ? -1 : 1;
      else if (never) seed[same[vertex]] = -1;
      else if (own) seed[same[vertex]] = 1;
      else if (isSkin(colour) && seed[same[vertex]] === 0) seed[same[vertex]] = -1;
    }
    const edges = [];
    for (let at = 0; at < indices.length; at += 3)
      for (let corner = 0; corner < 3; corner++) {
        const [a, b] = [same[indices[at + corner]], same[indices[at + ((corner + 1) % 3)]]];
        if (a < b) edges.push([a, b]);
      }
    const side = thinnestParting(
      count,
      edges.filter(([a, b]) => height(a) < free && height(b) < free),
      (vertex) => seed[vertex] === 1,
      (vertex) => seed[vertex] === -1,
    );
    const hair = Uint8Array.from(same, (place) => (height(place) < free ? side[place] : seed[place] === 1 ? 1 : 0));

    // What is as red as the hair but hangs from none of it is a stain it left on the shoulders.
    const lock = Int32Array.from(same);
    const lockOf = (vertex) => {
      while (lock[vertex] !== vertex) vertex = lock[vertex] = lock[lock[vertex]];
      return vertex;
    };
    for (const [a, b] of edges) if (hair[a] && hair[b]) lock[lockOf(a)] = lockOf(b);
    const sizes = new Map();
    for (let vertex = 0; vertex < count; vertex++)
      if (hair[vertex]) sizes.set(lockOf(vertex), (sizes.get(lockOf(vertex)) ?? 0) + 1);
    const most = Math.max(...sizes.values());
    for (let vertex = 0; vertex < count; vertex++)
      if (hair[vertex] && height(vertex) > loose - 0.03 && sizes.get(lockOf(vertex)) < most) hair[vertex] = 0;

    const across = (vertex) => Math.min(1, Math.max(0, (places[vertex * 3] + wide) / (2 * wide)));
    const down = (vertex) => (top - height(vertex)) / (top - end);
    const rows = Array.from({ length: strands }, () => Array.from({ length: links }, () => ({ sum: 0, n: 0 })));
    for (let vertex = 0; vertex < count; vertex++) {
      const link = Math.round(down(vertex) * (links - 1));
      if (!hair[vertex] || link < 0 || link >= links) continue;
      const row = rows[Math.round(across(vertex) * (strands - 1))][link];
      row.sum += places[vertex * 3 + 2];
      row.n++;
    }
    const inHead = ([x, y, z]) =>
      [0, 1, 2].map((row) => {
        const m = (column) => matrices[head * 16 + column * 4 + row];
        return m(0) * x + m(1) * y + m(2) * z + m(3);
      });
    // The hair on the head itself moves with it, on a joint of its own: the face is told by the head's (face.mjs).
    const crown = joints.length;
    const crownNode = document.createNode("Crown");
    joints[head].addChild(crownNode);
    skin.addJoint(crownNode);
    const added = [...matrices.slice(head * 16, head * 16 + 16)];
    rows.forEach((row, strand) => {
      let above = joints[head];
      let from = [0, 0, 0];
      let depth = bindPlace(matrices, head)[2];
      row.forEach(({ sum, n }, link) => {
        if (n > 0) depth = sum / n;
        const x = strands === 1 ? 0 : -wide + (2 * wide * strand) / (strands - 1);
        const local = inHead([x, (top - ((top - end) * link) / (links - 1)) * tall, depth]);
        const node = document
          .createNode(`Hair_${strand}_${link}`)
          .setTranslation(local.map((value, axis) => value - from[axis]));
        above.addChild(node);
        skin.addJoint(node);
        const bind = matrices.slice(head * 16, head * 16 + 16);
        for (const axis of [0, 1, 2]) bind[12 + axis] -= local[axis];
        added.push(...bind);
        [above, from] = [node, local];
      });
    });
    inverse.setArray(Float32Array.from([...matrices, ...added]));

    const nextJoints = new Uint16Array(count * 4);
    const nextWeights = new Float32Array(count * 4);
    const first = crown + 1;
    let hung = 0;
    for (let vertex = 0; vertex < count; vertex++) {
      const [own, shares] = [bones.getElement(vertex, []), weights.getElement(vertex, [])];
      let held = own.map((joint, slot) => [joint, shares[slot]]);
      if (hair[vertex]) {
        hung++;
        held = downChain(down(vertex), links).flatMap(([link, along]) =>
          link < 0
            ? [[crown, along]]
            : between(across(vertex), strands).map(([strand, share]) => [first + strand * links + link, along * share]),
        );
      }
      held.forEach(([joint, weight], slot) => {
        nextJoints[vertex * 4 + slot] = joint;
        nextWeights[vertex * 4 + slot] = Math.min(1, weight);
      });
    }
    bones.setArray(nextJoints);
    weights.setNormalized(false).setArray(nextWeights);
    const cut = cutApart(
      primitive,
      same,
      hair,
      (vertex) => height(vertex) > free - 0.01,
      200,
      (rim) => rim.find((vertex) => hair[vertex] || seed[same[vertex]] === -1),
    );
    console.log(`  ${hung} vertices of hair hung on ${strands} chains, ${cut} faces cut`);
  };
}
