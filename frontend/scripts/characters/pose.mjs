// Skeleton poses from channels: world matrices per frame, and the fixes built on them (grounding, IK).
import { Matrix4, Quaternion, Vector3 } from "three";
import { borrowed, channelMap, sampleChannel } from "./channels.mjs";

/** How high a `grounded` part keeps the lowest joint off the floor (joints sit inside the body). */
const GROUND_CLEARANCE = 0.06;

/**
 * Moves the hips frame by frame so the lowest joint stays GROUND_CLEARANCE off the floor: some Meshy
 * library moves (getting up) are exported sunk below it, drifting. `document` is the channels' export.
 */
export function grounded(channels, document) {
  const nodes = document.getRoot().listNodes();
  const parentOf = parentsOf(nodes);
  const hipsNode = nodes.find((node) => node.getName().endsWith("Hips"));
  const body = [];
  const gather = (node) => {
    body.push(node);
    node.listChildren().forEach(gather);
  };
  gather(hipsNode);
  const animated = channelMap(channels);
  const hips = animated.get(`${hipsNode.getName()}/translation`);
  const values = [...hips.values];

  hips.times.forEach((time, frame) => {
    const worldOf = worldPose(animated, parentOf, time);
    const lowest = Math.min(...body.map((node) => worldOf(node).elements[13]));
    values[frame * 3 + 1] += GROUND_CLEARANCE - lowest;
  });
  return channels.map((channel) => (channel === hips ? { ...channel, values } : channel));
}

/**
 * The shared rest clip's hands hover over the lender's belly, over nothing on another body: two-bone IK
 * (elbow kept on its side) lays them on the uppermost thigh near the knee. `document` is the receiving body.
 */
export function handsOnLap(channels, document) {
  const nodes = document.getRoot().listNodes();
  const parentOf = parentsOf(nodes);
  const bone = (name) => nodes.find((node) => node.getName().endsWith(`:${name}`) || node.getName() === name);
  const animated = channelMap(channels);
  const rotationOf = (node) => node && animated.get(`${node.getName()}/rotation`);
  const sides = ["Left", "Right"].map((side) => ({
    side,
    arm: bone(`${side}Arm`),
    fore: bone(`${side}ForeArm`),
    // The fingertips are what rests on the thigh (the wrist bone sits a hand short of them).
    hand: bone(`${side}HandMiddle4`) ?? bone(`${side}Hand`),
  }));
  const legs = ["Left", "Right"].map((side) => ({ hip: bone(`${side}UpLeg`), knee: bone(`${side}Leg`) }));
  if (sides.some(({ arm, fore, hand }) => !rotationOf(arm) || !rotationOf(fore) || !hand)) return channels;
  if (legs.some(({ hip, knee }) => !hip || !knee)) return channels;

  const replaced = new Map();
  for (const { side, arm, fore, hand } of sides) {
    const armChannel = rotationOf(arm);
    const times = armChannel.times;
    const armValues = [];
    const foreValues = [];
    for (const time of times) {
      const worldOf = worldPose(animated, parentOf, time);
      const position = (node) => new Vector3().setFromMatrixPosition(worldOf(node));
      const rotation = (node) => {
        const q = new Quaternion();
        worldOf(node).decompose(new Vector3(), q, new Vector3());
        return q;
      };

      const shoulder = position(arm);
      const elbow = position(fore);
      const wrist = position(hand);
      const upper = elbow.distanceTo(shoulder);
      const lower = wrist.distanceTo(elbow);
      // As far towards the knee as the arm reaches unlocked; the crossed-over thigh if in reach, else the hand's own.
      const [left, right] = legs.map(({ hip, knee }) => ({ hip: position(hip), knee: position(knee) }));
      const across = new Vector3().subVectors(left.hip, right.hip).normalize();
      const restOn = (leg) => {
        const thigh = leg.knee.distanceTo(leg.hip);
        const at = (share) =>
          leg.hip
            .clone()
            .lerp(leg.knee, share)
            .addScaledVector(new Vector3(0, 1, 0), thigh * 0.25)
            .addScaledVector(across, (side === "Left" ? 1 : -1) * thigh * 0.12);
        let share = 0.75;
        while (share > 0.1 && at(share).distanceTo(shoulder) > (upper + lower) * 0.97) share -= 0.05;
        return { share, target: at(share) };
      };
      const lap = restOn(left.knee.y >= right.knee.y ? left : right);
      const own = restOn(side === "Left" ? left : right);
      const { target } = lap.share >= 0.35 || lap.share >= own.share ? lap : own;

      const reach = Math.min(
        upper + lower - 1e-4,
        Math.max(Math.abs(upper - lower) + 1e-4, target.distanceTo(shoulder)),
      );
      const aim = new Vector3().subVectors(target, shoulder).normalize();
      // The elbow keeps to the side it bends to now.
      const out = new Vector3().subVectors(elbow, shoulder);
      out.addScaledVector(aim, -out.dot(aim));
      if (out.lengthSq() < 1e-10) out.set(0, -1, 0).addScaledVector(aim, aim.y);
      out.normalize();
      const cos = (upper * upper + reach * reach - lower * lower) / (2 * upper * reach);
      const angle = Math.acos(Math.min(1, Math.max(-1, cos)));
      const newElbow = shoulder
        .clone()
        .addScaledVector(aim, upper * Math.cos(angle))
        .addScaledVector(out, upper * Math.sin(angle));
      const newWrist = shoulder.clone().addScaledVector(aim, reach);

      const turnArm = new Quaternion().setFromUnitVectors(
        elbow.clone().sub(shoulder).normalize(),
        newElbow.clone().sub(shoulder).normalize(),
      );
      const movedWrist = wrist.clone().sub(shoulder).applyQuaternion(turnArm).add(shoulder);
      const turnFore = new Quaternion().setFromUnitVectors(
        movedWrist.sub(newElbow).normalize(),
        newWrist.clone().sub(newElbow).normalize(),
      );
      const armWorld = turnArm.clone().multiply(rotation(arm));
      const foreWorld = turnFore.clone().multiply(turnArm).multiply(rotation(fore));
      const armLocal = rotation(parentOf.get(arm)).invert().multiply(armWorld);
      const foreLocal = armWorld.clone().invert().multiply(foreWorld);
      armValues.push(...armLocal.toArray());
      foreValues.push(...foreLocal.toArray());
    }
    replaced.set(armChannel, { ...armChannel, values: armValues });
    replaced.set(rotationOf(fore), { ...rotationOf(fore), times: [...times], values: foreValues });
  }
  return channels.map((channel) => replaced.get(channel) ?? channel);
}

export function parentsOf(nodes) {
  const parentOf = new Map();
  for (const node of nodes) for (const child of node.listChildren()) parentOf.set(child, node);
  return parentOf;
}

/** A memoized node → world matrix lookup at `time`, unanimated nodes at their rest pose. */
export function worldPose(animated, parentOf, time) {
  const world = new Map();
  const worldOf = (node) => {
    if (world.has(node)) return world.get(node);
    const at = (pathName, rest) => {
      const channel = animated.get(`${node.getName()}/${pathName}`);
      return channel ? sampleChannel(channel, time) : rest;
    };
    const local = new Matrix4().compose(
      new Vector3().fromArray(at("translation", node.getTranslation())),
      new Quaternion().fromArray(at("rotation", node.getRotation())).normalize(),
      new Vector3().fromArray(at("scale", node.getScale())),
    );
    const parent = parentOf.get(node);
    const matrix = parent ? worldOf(parent).clone().multiply(local) : local;
    world.set(node, matrix);
    return matrix;
  };
  return worldOf;
}

/** Bones whose way at rest differs with how a body was modelled (arms further down, legs apart), and the next joint. */
const LIMBS = { Arm: "ForeArm", ForeArm: "Hand", UpLeg: "Leg", Leg: "Foot" };

/**
 * A clip made on `lender` for a body that was modelled in another stance: every limb runs the way the lender's does, and
 * the trunk, head and feet turn as far from their own rest as the lender's do from theirs. Played as it is, such a clip
 * pinches the waist and curls the toes. Only the hips move (`hipsScale` times as far).
 */
export function refitted(channels, lender, document, { hipsScale }) {
  const animated = channelMap(channels);
  const nodesOf = (from) => from.getRoot().listNodes();
  const [theirs, own] = [lender, document].map((from) => new Map(nodesOf(from).map((node) => [node.getName(), node])));
  const [theirParent, ownParent] = [lender, document].map((from) => parentsOf(nodesOf(from)));
  const [theirRest, ownRest] = [theirParent, ownParent].map((parents) => worldPose(new Map(), parents, 0));
  const turnOf = (matrix) => {
    const turn = new Quaternion();
    matrix.decompose(new Vector3(), turn, new Vector3());
    return turn;
  };
  const way = (bones, rest, name) => {
    const [, prefix, side, part] = /^(.*?)(Left|Right)(\w+)$/.exec(name) ?? [];
    const next = LIMBS[part] && bones.get(`${prefix}${side}${LIMBS[part]}`);
    if (!next) return null;
    const [from, to] = [bones.get(name), next].map((node) => new Vector3().setFromMatrixPosition(rest(node)));
    return to.sub(from).normalize();
  };
  const turned = [...animated.values()].filter(({ bone, path }) => path === "rotation" && own.has(bone));
  // What turns this body's bone at rest into the lender's, then out of the lender's rest.
  const fits = new Map(
    turned.map(({ bone }) => {
      const [from, to] = [way(own, ownRest, bone), way(theirs, theirRest, bone)];
      const fit = from && to ? new Quaternion().setFromUnitVectors(from, to) : new Quaternion();
      fit.multiply(turnOf(ownRest(own.get(bone)))).premultiply(turnOf(theirRest(theirs.get(bone))).invert());
      return [bone, fit];
    }),
  );
  const times = turned.reduce((longest, { times }) => (times.length > longest.length ? times : longest), []);
  const values = new Map(turned.map(({ bone }) => [bone, []]));
  for (const time of times) {
    const theirPose = worldPose(animated, theirParent, time);
    const placed = new Map();
    const place = (node) => {
      const name = node.getName();
      if (placed.has(name)) return placed.get(name);
      const parent = ownParent.get(node);
      const above = parent ? place(parent) : new Quaternion();
      const turn = fits.has(name)
        ? turnOf(theirPose(theirs.get(name))).multiply(fits.get(name))
        : above.clone().multiply(new Quaternion().fromArray(node.getRotation()));
      if (fits.has(name)) values.get(name).push(...above.clone().invert().multiply(turn).normalize().toArray());
      placed.set(name, turn);
      return turn;
    };
    for (const bone of fits.keys()) place(own.get(bone));
  }
  return [
    ...turned.map((channel) => ({ ...channel, times: [...times], values: steady(values.get(channel.bone)) })),
    ...borrowed(channels, { hipsScale }).filter(({ path }) => path === "translation"),
  ];
}

/** Each turn on the same side as the one before: a quaternion and its negative are the same, but not to interpolate. */
function steady(turns) {
  for (let at = 4; at < turns.length; at += 4) {
    const dot = [0, 1, 2, 3].reduce((sum, axis) => sum + turns[at + axis] * turns[at - 4 + axis], 0);
    if (dot < 0) for (const axis of [0, 1, 2, 3]) turns[at + axis] *= -1;
  }
  return turns;
}

/** Hips height in the rest pose, in the rig's units. */
export function restHipsHeight(document) {
  const hips = document
    .getRoot()
    .listNodes()
    .find((node) => node.getName().endsWith("Hips"));
  if (!hips) throw new Error("No hips bone in the rig");
  return hips.getTranslation()[1];
}
