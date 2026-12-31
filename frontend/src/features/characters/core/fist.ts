import { useMemo } from "react";
import { Vector3, type Object3D } from "three";
import { findBone, type BoneName } from "./bones";

const JOINTS = {
  Right: ["RightHandIndex1", "RightHandIndex2", "RightHandRing1", "RightHandRing2", "RightHandPinky1"],
  Left: ["LeftHandIndex1", "LeftHandIndex2", "LeftHandRing1", "LeftHandRing2", "LeftHandPinky1"],
} as const satisfies Record<string, readonly BoneName[]>;

/** A hand on a rig with fingers, read off its joints: each rig turns its hand bone its own way. All in the bone's frame. */
export interface Fist {
  /** The middle of what the fingers close round. */
  grip: Vector3;
  /** Unit ways: along the fingers from the wrist, out on the thumb's side, and out of the palm. */
  fingers: Vector3;
  thumb: Vector3;
  palm: Vector3;
}

/** Fills `out` with `hand`'s fist as its fingers are now; false on a rig without fingers. */
export function readFist(joints: readonly Object3D[], out: Fist, side: "Left" | "Right" = "Right"): boolean {
  const [index, index2, ring, ring2, pinky] = joints;
  if (!index || !index2 || !ring || !ring2 || !pinky) return false;
  const { grip, fingers, thumb, palm } = out;
  grip.copy(index2.position).applyQuaternion(index.quaternion).add(index.position);
  palm.copy(ring2.position).applyQuaternion(ring.quaternion).add(ring.position);
  grip.add(palm).add(index.position).add(ring.position).multiplyScalar(0.25);
  fingers.addVectors(index.position, pinky.position).normalize();
  thumb.subVectors(index.position, pinky.position);
  thumb.addScaledVector(fingers, -thumb.dot(fingers)).normalize();
  palm.crossVectors(thumb, fingers).multiplyScalar(side === "Right" ? 1 : -1);
  return true;
}

export function emptyFist(): Fist {
  return { grip: new Vector3(), fingers: new Vector3(), thumb: new Vector3(), palm: new Vector3() };
}

/** Reads the figure's fist as it is right then (call it each frame); null on a rig without fingers. */
export function useFist(figure: Object3D, side: "Left" | "Right" = "Right"): () => Fist | null {
  return useMemo(() => {
    const joints = JOINTS[side].flatMap((name) => findBone(figure, name) ?? []);
    const fist = emptyFist();
    return () => (readFist(joints, fist, side) ? fist : null);
  }, [figure, side]);
}
