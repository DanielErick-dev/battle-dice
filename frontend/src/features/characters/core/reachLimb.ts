import { Quaternion, Vector3, type Object3D } from "three";

const [root, joint, end, aim] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const [axis, from, to] = [new Vector3(), new Vector3(), new Vector3()];
const [turn, own] = [new Quaternion(), new Quaternion()];

/** Turns `bone` by `turn` in the world, over the pose it is in. */
function turnInWorld(bone: Object3D): void {
  bone.parent?.getWorldQuaternion(own);
  // own⁻¹ · turn · own, applied before the bone's own turn.
  bone.quaternion.premultiply(own).premultiply(turn).premultiply(own.invert());
  bone.updateWorldMatrix(false, true);
}

/**
 * Bends a limb so its `tip` (an ankle, a wrist) comes to `target`, `share` of the way there, folding in the plane it
 * already folds in. Out of reach it stretches towards it. Run once the clip has posed the figure.
 */
export function reachLimb(upper: Object3D, lower: Object3D, tip: Object3D, target: Vector3, share: number): void {
  if (share <= 0) return;
  upper.updateWorldMatrix(true, true);
  root.setFromMatrixPosition(upper.matrixWorld);
  joint.setFromMatrixPosition(lower.matrixWorld);
  end.setFromMatrixPosition(tip.matrixWorld);
  aim.copy(end).lerp(target, Math.min(1, share));
  const first = root.distanceTo(joint);
  const second = joint.distanceTo(end);
  const span = Math.min((first + second) * 0.998, Math.max(Math.abs(first - second) * 1.002, root.distanceTo(aim)));

  // The joint opened or closed until root and tip are `span` apart.
  from.subVectors(root, joint).normalize();
  to.subVectors(end, joint).normalize();
  axis.crossVectors(from, to);
  if (axis.lengthSq() < 1e-8) axis.set(1, 0, 0).cross(from);
  axis.normalize();
  const cosine = (first ** 2 + second ** 2 - span ** 2) / (2 * first * second);
  const wanted = Math.acos(Math.min(1, Math.max(-1, cosine)));
  turn.setFromAxisAngle(axis, wanted - from.angleTo(to));
  turnInWorld(lower);

  // Then the whole limb swung onto the target.
  end.setFromMatrixPosition(tip.matrixWorld);
  from.subVectors(end, root).normalize();
  to.subVectors(aim, root).normalize();
  turn.setFromUnitVectors(from, to);
  turnInWorld(upper);
}
