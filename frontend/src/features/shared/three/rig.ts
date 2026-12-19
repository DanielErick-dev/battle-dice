"use client";

import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import { Box3, Quaternion, Vector3, type Bone, type Object3D } from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { boundLoosely } from "@/features/shared/three/looseBounds";

// Rigged models with no clips (the island's fauna, the Leviathan, the Voidwraith): only bones turned each frame.

export const X = new Vector3(1, 0, 0);
export const Y = new Vector3(0, 1, 0);
export const Z = new Vector3(0, 0, 1);
const turn = new Quaternion();

/** A bone bent about an axis of the model's own frame, whatever its rig's local axes are. */
export interface Joint {
  bone: Bone;
  rest: Quaternion;
  /** The parent's rest orientation in the model's frame, and its inverse. */
  parent: Quaternion;
  parentInverse: Quaternion;
}

export function joint(root: Object3D, name: string): Joint | null {
  const bone = root.getObjectByName(name) as Bone | undefined;
  if (!bone?.parent) return null;
  root.updateMatrixWorld(true);
  const rootInverse = root.getWorldQuaternion(new Quaternion()).invert();
  const parent = rootInverse.multiply(bone.parent.getWorldQuaternion(new Quaternion()));
  return { bone, rest: bone.quaternion.clone(), parent, parentInverse: parent.clone().invert() };
}

/** Sets the joint to its rest pose turned by `angle` about the model-frame `axis`. */
export function bend(target: Joint | null, axis: Vector3, angle: number): void {
  if (!target) return;
  turn.setFromAxisAngle(axis, angle);
  target.bone.quaternion.copy(target.parentInverse).multiply(turn).multiply(target.parent).multiply(target.rest);
}

/** A bone with its rest turn, so each frame starts again from rest. */
export interface RigBone {
  bone: Bone;
  rest: Quaternion;
}

export function rigBone(root: Object3D, name: string): RigBone | null {
  const bone = root.getObjectByName(name) as Bone | undefined;
  return bone ? { bone, rest: bone.quaternion.clone() } : null;
}

const scratch = { parent: new Quaternion(), figure: new Quaternion(), axis: new Vector3(), turn: new Quaternion() };

/** Turns a bone by `angle` round an axis of the figure's own frame, on top of this frame's turns; parents first. */
export function turnInFigure(figure: Object3D, { bone }: RigBone, axis: Vector3, angle: number): void {
  if (angle === 0 || !bone.parent) return;
  bone.parent.getWorldQuaternion(scratch.parent);
  figure.getWorldQuaternion(scratch.figure);
  // The figure's axis, seen from the parent's frame.
  scratch.parent.invert().multiply(scratch.figure);
  scratch.axis.copy(axis).applyQuaternion(scratch.parent).normalize();
  scratch.turn.setFromAxisAngle(scratch.axis, angle);
  bone.quaternion.premultiply(scratch.turn);
}

/** A clone of a rigged prop with its own skeleton, scaled so `measure` of its bounds comes to `size`. */
export function useRigged(
  url: string,
  size: number,
  measure: "x" | "y" | "z",
  count: number,
  shadows: boolean,
): Object3D[] {
  const { scene } = useGLTF(url);
  return useMemo(() => {
    scene.updateMatrixWorld(true);
    const extent = new Box3().setFromObject(scene).getSize(new Vector3())[measure] || 1;
    return Array.from({ length: count }, () => {
      const copy = cloneSkinned(scene);
      copy.scale.multiplyScalar(size / extent);
      copy.traverse((node) => {
        // Bounded by the bind pose, grown so a raised wing isn't culled at the screen's edge.
        boundLoosely(node);
        node.castShadow = shadows;
      });
      return copy;
    });
  }, [scene, size, measure, count, shadows]);
}
