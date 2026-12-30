// Cloth hanging in front of the legs: Meshy's rig ties each half to one leg, so a wide stance tears it down the middle.
import { bindPlace, smoothOver, toSegment, weldedTo } from "./hair.mjs";

const SMOOTHING = 4;
/** How much each edge leans to its own leg: at 1 the cloth turns inside out over crossed legs, at 0 it ignores a stride. */
const LEAN = 0.35;
const LEG_BONE = /(Left|Right)(UpLeg|Leg|Foot|ToeBase|Toe_End)/;

function ease(value) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

/**
 * What a point of the cloth follows, as shares of [left thigh, right thigh, left shin, right shin]: leaning from
 * one leg to the other, and from thigh to shin around the knees' height. `knee` is the left one, on the +x side.
 */
export function drapeShares([x, y], knee, thigh) {
  const left = 0.5 + (ease((x / knee[0] + 1) / 2) - 0.5) * LEAN;
  const shin = ease((knee[1] + thigh * 0.35 - y) / (thigh * 0.7));
  return [left * (1 - shin), (1 - left) * (1 - shin), left * shin, (1 - left) * shin];
}

/** `share` of a vertex's leg weight handed to `drape` ([joint, weight] pairs); the four heaviest stay, adding up to 1. */
export function redrape(held, legJoints, drape, share) {
  const mixed = new Map();
  const give = (joint, weight) => weight > 0 && mixed.set(joint, (mixed.get(joint) ?? 0) + weight);
  let taken = 0;
  for (const [joint, weight] of held) {
    const moved = legJoints.has(joint) ? weight * share : 0;
    taken += moved;
    give(joint, weight - moved);
  }
  for (const [joint, weight] of drape) give(joint, weight * taken);
  const heaviest = [...mixed].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const total = heaviest.reduce((sum, [, weight]) => sum + weight, 0) || 1;
  return heaviest.map(([joint, weight]) => [joint, weight / total]);
}

/** `skirt.off` is how far from the legs' bones the cloth starts, as a share of the height. Returns how many vertices changed. */
export function drapeSkirt(document, skirt) {
  const root = document.getRoot();
  const skin = root.listSkins()[0];
  const primitive = root.listMeshes()[0].listPrimitives()[0];
  const [positions, jointsOf, weightsOf] = ["POSITION", "JOINTS_0", "WEIGHTS_0"].map((name) =>
    primitive.getAttribute(name),
  );
  const names = skin.listJoints().map((joint) => joint.getName());
  const inverse = skin.getInverseBindMatrices().getArray();
  const jointOf = (end) => names.findIndex((name) => name.endsWith(`:${end}`));
  const place = (end) => bindPlace(inverse, jointOf(end));
  const legJoints = new Set(names.flatMap((name, index) => (LEG_BONE.test(name) ? [index] : [])));
  const hung = ["LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg"].map(jointOf);
  const [hip, knee] = [place("LeftUpLeg"), place("LeftLeg")];
  const thigh = hip[1] - knee[1];
  const bones = ["Left", "Right"].flatMap((side) => {
    const [top, middle, end] = [place(`${side}UpLeg`), place(`${side}Leg`), place(`${side}Foot`)];
    return [
      [top, middle],
      [middle, end],
    ];
  });

  const count = positions.getCount();
  const height = positions.getMax([])[1] - positions.getMin([])[1];
  const share = Float32Array.from({ length: count }, (_, vertex) => {
    const at = positions.getElement(vertex, []);
    const off = Math.min(...bones.map(([a, b]) => toSegment(at, a, b))) / height;
    const between = ease((1.15 - Math.abs(at[0]) / knee[0]) / 0.3);
    // Only the front: the back of a skirt would come up between the legs of someone sitting down.
    const ahead = ease((at[2] - knee[2]) / (height * 0.02) + 0.5);
    return ahead * between * ease((off - skirt.off) / (skirt.off * 0.35)) * ease((hip[1] - at[1]) / (thigh * 0.4));
  });
  const same = weldedTo(positions.getArray());
  const eased = smoothOver(share, primitive.getIndices().getArray(), same, SMOOTHING);

  const joints = new Uint16Array(count * 4);
  const weights = new Float32Array(count * 4);
  for (let vertex = 0; vertex < count; vertex++) {
    const [bound, heldBy] = [jointsOf.getElement(vertex, []), weightsOf.getElement(vertex, [])];
    const shares = drapeShares(positions.getElement(vertex, []), knee, thigh);
    const drape = hung.map((joint, index) => [joint, shares[index]]);
    const held = bound.map((joint, index) => [joint, heldBy[index]]);
    redrape(held, legJoints, drape, eased[vertex]).forEach(([joint, weight], index) => {
      joints[vertex * 4 + index] = joint;
      weights[vertex * 4 + index] = weight;
    });
  }
  jointsOf.setArray(joints);
  weightsOf.setNormalized(false).setArray(weights);
  return eased.reduce((sum, value) => sum + (value > 0.5 ? 1 : 0), 0);
}
