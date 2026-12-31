// A long coat gets bones of its own, strips hung round the hips that the game swings (core/strands.ts): Meshy ties the
// cloth to the legs, and the two run as one.
import { bodyOf, edgesOf, holdAgain, NewJoints, piecesOf } from "./body.mjs";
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
    const body = bodyOf(document);
    const { skin, joints, names, primitive, position, bones, weights, places, count, indices, tall, height, heldBy } =
      body;
    const matrices = skin.getInverseBindMatrices().getArray();
    const hips = names.findIndex((name) => name.endsWith("Hips"));

    // Below the cut the pieces that reach the floor are the legs, and the rest is cloth.
    const same = weldedTo(places);
    const find = piecesOf(indices, same, (vertex) => height(vertex) <= (edge ? top : cut));
    const edgeAt = (vertex) => (edge ? edgeOf(edge, (height(vertex) - hem) / (top - hem)) : 0);
    const skirt =
      edge &&
      partSkirt({ places, normals: primitive.getAttribute("NORMAL").getArray(), matrices, names, tall, edgeAt });
    const legs = new Set();
    for (let vertex = 0; vertex < count; vertex++) if (height(vertex) < 0.02) legs.add(find(vertex));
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
    const edges = edgesOf(indices, same, (vertex) => height(vertex) < top && arms(vertex) < 0.3);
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
    const firstJoint = joints.length;
    const hung = new NewJoints(document, skin, hips);
    for (let strip = 0; strip < strips; strip++) {
      let above = joints[hips];
      let from = [0, 0, 0];
      for (let joint = 0; joint < JOINTS; joint++) {
        const { sum, n } = nearestCloth(rows, strip, joint);
        const place = [sum[0] / n, (top - ((top - hem) * joint) / (JOINTS - 1)) * tall, sum[1] / n];
        const local = hung.local(place);
        above = hung.add(`Coat_${strip}_${joint}`, above, local, from);
        from = local;
      }
    }
    // Joints though nothing is weighted to them, or pruning would drop them.
    hooks.forEach((place, index) => hung.add(`Sash_${index}`, joints[hips], hung.local(place)));
    hung.done();

    // Loose from the cut down, taken over by the hips on the way up to the waist.
    const beyondEdge = (vertex) => {
      const from = roundFrom(opening, places[vertex * 3], places[vertex * 3 + 2] - middle[2]);
      return Math.min(from, 1 - from) > edgeAt(vertex);
    };
    const legWeights = skirt && [bones.getArray().slice(), weights.getArray().slice(), weights.getNormalized()];
    let swinging = 0;
    holdAgain(body, (vertex) => {
      let held = heldBy(vertex);
      if (cloth[vertex]) {
        swinging++;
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
      return merged(held);
    });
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
    console.log(`  ${swinging} vertices of coat hung on ${strips} strips of bones`);
  };
}
