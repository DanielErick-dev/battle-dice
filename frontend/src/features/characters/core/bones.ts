import { useMemo } from "react";
import type { Object3D } from "three";

/** The Mixamo bones the effects hold on to (Meshy rigs; `headfront` is its joint at the front of the face). */
export type BoneName =
  | "Hips"
  | "Spine2"
  | "Head"
  | "HeadTop_End"
  | "headfront"
  | "LeftArm"
  | "RightArm"
  | "LeftForeArm"
  | "RightForeArm"
  | "LeftHand"
  | "RightHand"
  | "LeftHandIndex1"
  | "LeftHandIndex2"
  | "LeftHandMiddle1"
  | "LeftHandPinky1"
  | "LeftHandRing1"
  | "LeftHandRing2"
  | "RightHandIndex1"
  | "RightHandIndex2"
  | "RightHandIndex3"
  | "RightHandMiddle1"
  | "RightHandMiddle4"
  | "RightHandPinky1"
  | "RightHandRing1"
  | "RightHandRing2"
  | `${"Left" | "Right"}Fingers_${0 | 1}`
  | `${"Left" | "Right"}Thumb`
  | "RightUpLeg"
  | "RightLeg"
  | "LeftFoot"
  | "RightFoot";

/** The rig's bone ending in `name` (the loader drops the "mixamorig:" colon). */
export function findBone(figure: Object3D, name: BoneName): Object3D | null {
  let bone: Object3D | null = null;
  figure.traverse((node) => {
    if (!bone && "isBone" in node && node.name.endsWith(name)) bone = node;
  });
  return bone;
}

/** `findBone`, looked up again only when the figure changes. */
export function useBone(figure: Object3D, name: BoneName): Object3D | null {
  return useMemo(() => findBone(figure, name), [figure, name]);
}
