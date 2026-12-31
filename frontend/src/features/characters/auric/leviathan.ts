import { PROPS } from "@/features/characters/core/props";
import { bend, joint, useRigged, Y, type Joint } from "@/features/shared/three/rig";
import type { Object3D } from "three";
import { useMemo } from "react";

/** The Tidewyrm's tail, root first, and its neck up to the head (Meshy's rig: the head reaches out along +z). */
const TAIL = [
  "Bone_021",
  "Bone_020",
  "Bone_019",
  "Bone_018",
  "Bone_017",
  "Bone_016",
  "Bone_015",
  "Bone_014",
  "Bone_013",
  "Bone_012",
  "Bone_011",
  "Bone_010",
];
const NECK = [
  "Bone_046",
  "Bone_045",
  "Bone_044",
  "Bone_043",
  "Bone_042",
  "Bone_041",
  "Bone_040",
  "Bone_039",
  "Bone_038",
];
/** Turns the model so its head leads along +x, the way the code moves it. */
export const LEVIATHAN_HEAD_TURN = Math.PI / 2;

export interface LeviathanRig {
  object: Object3D;
  tail: (Joint | null)[];
  neck: (Joint | null)[];
}

/** `count` Leviathans (Auric's Sea Dragon), each `length` long nose to tail. */
export function useLeviathans(count: number, length: number, shadows = true): LeviathanRig[] {
  const bodies = useRigged(PROPS.leviathan, length, "z", count, shadows);
  return useMemo(
    () =>
      bodies.map((object) => ({
        object,
        tail: TAIL.map((name) => joint(object, name)),
        neck: NECK.map((name) => joint(object, name)),
      })),
    [bodies],
  );
}

/** A swimming wave running down its body from neck to tail tip, `strength` 0 (still) to 1; `curl` bends every joint its way. */
export function swim(rig: LeviathanRig, time: number, strength: number, curl = 0): void {
  rig.neck.forEach((bone, index) => bend(bone, Y, Math.sin(time * 2.4 + index * 0.5) * 0.06 * strength + curl));
  rig.tail.forEach((bone, index) => bend(bone, Y, Math.sin(time * 3 - index * 0.6) * 0.16 * strength - curl));
}
