// Skeleton poses from channels: world matrices per frame, and the fixes built on them (grounding, IK).
import { Matrix4, Quaternion, Vector3 } from "three";
import { channelMap, sampleChannel } from "./channels.mjs";

/** How high a `grounded` part keeps the lowest joint off the floor (joints sit inside the body). */
const GROUND_CLEARANCE = 0.06;
/** How far `skyward` turns the upper body, the seconds it eases in over, and the spine joints sharing the turn. */
const SKYWARD = { degrees: 55, from: 0.4, to: 1.3, joints: ["Spine1", "Spine2"] };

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
 * Bends the upper body over to the right so a shot aimed off to the left (an archer stands side-on) goes up
 * into the sky instead: each spine joint takes a share of a turn about the body's forward axis, eased in.
 */
export function skyward(channels, document) {
  const nodes = document.getRoot().listNodes();
  const parentOf = parentsOf(nodes);
  const animated = channelMap(channels);
  const joints = SKYWARD.joints.map((name) => nodes.find((node) => node.getName().endsWith(`:${name}`)));
  if (joints.some((joint) => !joint || !animated.get(`${joint.getName()}/rotation`))) return channels;
  const replaced = new Map();
  const share = (SKYWARD.degrees * Math.PI) / 180 / joints.length;
  const rotationOf = (matrix) => {
    const q = new Quaternion();
    matrix.decompose(new Vector3(), q, new Vector3());
    return q;
  };
  for (const [index, joint] of joints.entries()) {
    const channel = animated.get(`${joint.getName()}/rotation`);
    const values = [...channel.values];
    channel.times.forEach((time, frame) => {
      const ease = Math.min(1, Math.max(0, (time - SKYWARD.from) / (SKYWARD.to - SKYWARD.from)));
      const turn = share * ease * ease * (3 - 2 * ease);
      // The joints above this one have already turned the parent by `index` shares.
      const parent = new Quaternion()
        .setFromAxisAngle(new Vector3(0, 0, 1), turn * index)
        .multiply(rotationOf(worldPose(animated, parentOf, time)(parentOf.get(joint))));
      const delta = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), turn);
      const local = new Quaternion().fromArray(values, frame * 4);
      parent
        .clone()
        .invert()
        .multiply(delta)
        .multiply(parent)
        .multiply(local)
        .normalize()
        .toArray(values, frame * 4);
    });
    replaced.set(channel, { ...channel, values });
  }
  return channels.map((channel) => replaced.get(channel) ?? channel);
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

/** From this far apart (degrees) two rigs' bones count as rolled differently, not just posed differently. */
const ROLL_THRESHOLD = 60;

/**
 * Meshy and Mixamo roll the same bones differently about their own length: played as it is, a clip from the other
 * kind points every bone right but spins the skin round it, and blends into it swing the limbs the long way round.
 * Turns each bone by the roll its bind pose has in `document` and not in the `lender`.
 */
export function rerolled(channels, lender, document) {
  const theirs = bindRotations(lender);
  const own = bindRotations(document);
  const parents = new Map([...parentsOf(document.getRoot().listNodes())].map(([a, b]) => [a.getName(), b.getName()]));
  const rolls = new Map();
  for (const [bone, rotation] of own) {
    const from = theirs.get(bone);
    if (!from) continue;
    // Bones run along their own y: only the turn about it is roll.
    const { y, w } = from.clone().invert().multiply(rotation);
    rolls.set(bone, new Quaternion(0, y, 0, w).normalize());
  }
  const still = new Quaternion();
  const widest = Math.max(0, ...channels.map(({ bone }) => still.angleTo(rolls.get(bone) ?? still)));
  if ((widest * 180) / Math.PI < ROLL_THRESHOLD) return channels;
  return channels.map((channel) => {
    if (channel.path !== "rotation") return channel;
    const before = (rolls.get(parents.get(channel.bone)) ?? still).clone().invert();
    const after = rolls.get(channel.bone) ?? still;
    const values = [];
    for (let index = 0; index < channel.values.length; index += 4) {
      const local = new Quaternion().fromArray(channel.values, index);
      values.push(...before.clone().multiply(local).multiply(after).toArray());
    }
    return { ...channel, values };
  });
}

function bindRotations(document) {
  const nodes = document.getRoot().listNodes();
  const worldOf = worldPose(new Map(), parentsOf(nodes), 0);
  return new Map(
    nodes.map((node) => {
      const rotation = new Quaternion();
      worldOf(node).decompose(new Vector3(), rotation, new Vector3());
      return [node.getName(), rotation];
    }),
  );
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
