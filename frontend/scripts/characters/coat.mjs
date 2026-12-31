// A long coat gets bones of its own, strips hung round the hips that the game swings (clothSprings.ts): Meshy ties the
// cloth to the legs, and the two run as one.
import { bindPlace, weldedTo, withoutCrumbs } from "./hair.mjs";
import { edgeOf, partSkirt } from "./openSkirt.mjs";
import { cutApart, thinnestParting } from "./parting.mjs";

/** Joints down each strip, its tip included; the tip only gives the last bone its length. */
const JOINTS = 4;
/** A rim longer than this is a whole side of the leg under the cloth: a cap over it would show, the hole does not. */
const HIDDEN_RIM = 600;
/** Round an open skirt's waist, where Meshy also ties cloth to the hands beside it. */
const LIMB = /(Left|Right)(UpLeg|Leg|Foot|ToeBase|Arm|ForeArm|Hand)/;
/** How far to the side, in metres, a waist may reach: past it are the arms. */
const WAIST = 0.26;
const LEG = /(Left|Right)(UpLeg|Leg|Foot|ToeBase)/;

const smooth = (value) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

/** Where in a run of `count` stops `value` (0 to 1) falls: [[stop, share], [next stop, share]]. */
export function between(value, count) {
  const at = Math.min(1, Math.max(0, value)) * (count - 1);
  const stop = Math.min(count - 2, Math.floor(at));
  return [
    [stop, 1 - (at - stop)],
    [stop + 1, at - stop],
  ];
}

/** One entry per joint: a joint held twice loses a share in some readers. */
export function merged(held) {
  const shares = new Map();
  for (const [joint, weight] of held) if (weight > 0) shares.set(joint, (shares.get(joint) ?? 0) + weight);
  return [...shares];
}

/** The row a joint is placed by: its own, or the closest with cloth in it (up or down its strip first), where it has none. */
export function nearestCloth(rows, strip, joint) {
  let best = null;
  let least = Infinity;
  rows.forEach((row, across) =>
    row.forEach((spot, down) => {
      const away = Math.abs(across - strip) * row.length + Math.abs(down - joint);
      if (spot.n > 0 && away < least) [best, least] = [spot, away];
    }),
  );
  return best;
}

/** Round the hips from the coat's opening back to it, 0 to 1. */
export const roundFrom = (opening, x, z) => ((((Math.atan2(x, z) - opening) / (2 * Math.PI)) % 1) + 1) % 1;

/**
 * `cut`: a height where the legs are still loose inside the coat; `top` and `hem`: where the strips start and end; all
 * shares of the figure's height. `opening`: the angle of the front's slit (0 ahead, positive to her left); `strips`: how many.
 * `edge`: only for a skirt open over legs that show (openSkirt.mjs): how far round from the opening its front edges run,
 * at the hem and at the top.
 * `hooks`: places (metres, facing +z) on the belt for the game to hang things from, bones `Sash_<n>`.
 */
export function hangCoat({ cut, top, hem, opening, strips, edge = null, hooks = [] }) {
  return (document) => {
    const root = document.getRoot();
    const skin = root.listSkins()[0];
    const joints = skin.listJoints();
    const names = joints.map((joint) => joint.getName());
    const inverse = skin.getInverseBindMatrices();
    const matrices = inverse.getArray();
    const hips = names.findIndex((name) => name.endsWith("Hips"));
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

    // Below the cut the pieces that reach the floor are the legs, and the rest is cloth.
    const same = weldedTo(places);
    const parent = Int32Array.from(same);
    const find = (vertex) => {
      while (parent[vertex] !== vertex) vertex = parent[vertex] = parent[parent[vertex]];
      return vertex;
    };
    for (let at = 0; at < indices.length; at += 3) {
      const corners = [indices[at], indices[at + 1], indices[at + 2]];
      if (corners.some((vertex) => height(vertex) > (edge ? top : cut))) continue;
      parent[find(corners[1])] = find(corners[0]);
      parent[find(corners[2])] = find(corners[0]);
    }
    const edgeAt = (vertex) => (edge ? edgeOf(edge, (height(vertex) - hem) / (top - hem)) : 0);
    const skirt =
      edge &&
      partSkirt({ places, normals: primitive.getAttribute("NORMAL").getArray(), matrices, names, tall, edgeAt });
    const legs = new Set();
    for (let vertex = 0; vertex < count; vertex++) if (height(vertex) < 0.02) legs.add(find(vertex));
    const heldBy = (vertex) => {
      const [held, shares] = [bones.getElement(vertex, []), weights.getElement(vertex, [])];
      return held.map((joint, slot) => [joint, shares[slot]]);
    };
    const arms = (vertex) => {
      // Meshy ties some of an open skirt to the hands beside it: there only what stands apart from the legs is a hand.
      if (edge && height(vertex) < top) return legs.has(find(vertex)) ? 0 : 1;
      return heldBy(vertex).reduce(
        (sum, [joint, weight]) => sum + (/Shoulder|Arm|Hand/.test(names[joint]) ? weight : 0),
        0,
      );
    };
    // Up to the waist the thighs touch the cloth here and there: parted where the bridges are thinnest.
    const middle = bindPlace(matrices, hips);
    const seed = new Int8Array(count);
    for (let vertex = 0; vertex < count; vertex++)
      if (height(vertex) <= (skirt ? top : cut) && arms(vertex) < 0.3)
        seed[same[vertex]] = skirt ? skirt.side[vertex] : legs.has(find(vertex)) ? -1 : 1;
    const edges = [];
    for (let at = 0; at < indices.length; at += 3)
      for (let corner = 0; corner < 3; corner++) {
        const [a, b] = [same[indices[at + corner]], same[indices[at + ((corner + 1) % 3)]]];
        if (a < b && height(a) < top && height(b) < top && arms(a) < 0.3 && arms(b) < 0.3) edges.push([a, b]);
      }
    const cloth = thinnestParting(
      count,
      edges,
      (vertex) => seed[vertex] === 1,
      (vertex) => seed[vertex] === -1,
    );
    for (let vertex = 0; vertex < count; vertex++) cloth[vertex] = cloth[same[vertex]];

    // Each strip's joints lie on the cloth itself.
    const rows = Array.from({ length: strips }, () => Array.from({ length: JOINTS }, () => ({ sum: [0, 0], n: 0 })));
    const round = (vertex) => {
      const front = edgeAt(vertex);
      const share =
        (roundFrom(opening, places[vertex * 3], places[vertex * 3 + 2] - middle[2]) - front) / (1 - 2 * front);
      return Math.min(1, Math.max(0, share));
    };
    const down = (vertex) => (top - height(vertex)) / (top - hem);
    for (let vertex = 0; vertex < count; vertex++) {
      if (!cloth[vertex] || height(vertex) > top) continue;
      const row =
        rows[Math.round(round(vertex) * (strips - 1))][Math.min(JOINTS - 1, Math.round(down(vertex) * (JOINTS - 1)))];
      row.sum[0] += places[vertex * 3];
      row.sum[1] += places[vertex * 3 + 2];
      row.n++;
    }
    const buffer = inverse.getBuffer();
    const added = [];
    const firstJoint = joints.length;
    // In the hips' own frame: their bind matrix takes a place on the body into it.
    const inHips = ([x, y, z]) =>
      [0, 1, 2].map((row) => {
        const m = (column) => matrices[hips * 16 + column * 4 + row];
        return m(0) * x + m(1) * y + m(2) * z + m(3);
      });
    for (let strip = 0; strip < strips; strip++) {
      let above = joints[hips];
      let from = [0, 0, 0];
      for (let joint = 0; joint < JOINTS; joint++) {
        const { sum, n } = nearestCloth(rows, strip, joint);
        const place = [sum[0] / n, (top - ((top - hem) * joint) / (JOINTS - 1)) * tall, sum[1] / n];
        const local = inHips(place);
        const node = document
          .createNode(`Coat_${strip}_${joint}`)
          .setTranslation(local.map((value, axis) => value - from[axis]));
        above.addChild(node);
        skin.addJoint(node);
        // Turned as the hips are, only moved: the same bind matrix, shifted.
        const bind = matrices.slice(hips * 16, hips * 16 + 16);
        for (const axis of [0, 1, 2]) bind[12 + axis] -= local[axis];
        added.push(...bind);
        [above, from] = [node, local];
      }
    }
    hooks.forEach((place, index) => {
      const local = inHips(place);
      const node = document.createNode(`Sash_${index}`).setTranslation(local);
      joints[hips].addChild(node);
      // A joint though nothing is weighted to it, or pruning would drop it.
      skin.addJoint(node);
      const bind = matrices.slice(hips * 16, hips * 16 + 16);
      for (const axis of [0, 1, 2]) bind[12 + axis] -= local[axis];
      added.push(...bind);
    });
    inverse.setArray(Float32Array.from([...matrices, ...added])).setBuffer(buffer);

    // Loose from the cut down, taken over by the hips on the way up to the waist.
    const beyondEdge = (vertex) => {
      const from = roundFrom(opening, places[vertex * 3], places[vertex * 3 + 2] - middle[2]);
      return Math.min(from, 1 - from) > edgeAt(vertex);
    };
    const nextJoints = new Uint16Array(count * 4);
    const nextWeights = new Float32Array(count * 4);
    const legWeights = skirt && [bones.getArray().slice(), weights.getArray().slice(), weights.getNormalized()];
    let hung = 0;
    for (let vertex = 0; vertex < count; vertex++) {
      let held = heldBy(vertex);
      if (cloth[vertex]) {
        hung++;
        held = between(round(vertex), strips).flatMap(([strip, across]) =>
          between(down(vertex), JOINTS).map(([joint, along]) => [firstJoint + strip * JOINTS + joint, across * along]),
        );
      } else if (
        skirt
          ? height(vertex) > top && Math.abs(places[vertex * 3]) < WAIST && beyondEdge(vertex)
          : height(vertex) > cut
      ) {
        // Legs that show keep their own bend up to the belt; the skirt's own waist goes with the hips.
        const still = skirt || smooth((height(vertex) - cut) / 0.03) > 0;
        if (still && height(vertex) < top + 0.06)
          held = held.map(([joint, weight]) => [(skirt ? LIMB : LEG).test(names[joint]) ? hips : joint, weight]);
      }
      merged(held).forEach(([joint, weight], slot) => {
        nextJoints[vertex * 4 + slot] = joint;
        nextWeights[vertex * 4 + slot] = Math.min(1, weight);
      });
    }
    bones.setArray(nextJoints);
    weights.setNormalized(false).setArray(nextWeights);
    cutApart(
      primitive,
      same,
      cloth,
      (vertex) => height(vertex) > top - 0.015,
      skirt ? HIDDEN_RIM : Infinity,
      skirt ? ([first]) => skirt.paint(first, cloth[same[first]] === 1) : null,
    );
    if (skirt) {
      const left = withoutCrumbs(primitive.getIndices().getArray(), weldedTo(position.getArray()), true);
      primitive.getIndices().setArray(Uint32Array.from(left));
      const added = skirt.lineLegs(document, primitive, legWeights, (vertex) => cloth[vertex] === 1);
      console.log(`  ${added} faces of leg given back under the skirt`);
    }
    // Cloth and lining lie so close that a fold brings one through the other: each is drawn from its own side only.
    primitive.getMaterial().setDoubleSided(false);
    console.log(`  ${hung} vertices of coat hung on ${strips} strips of bones`);
  };
}
