/** The Voidwraith's bones (Meshy names them by number) and how code moves them, every turn in the figure's frame. */
import { Quaternion, Vector3, type Bone, type Object3D } from "three";

/** Which numbered bone is which, read off its rest pose (the figure faces +z, its right on +x). */
export const WRAITH_BONES = {
  spine: ["Bone_003", "Bone_002", "Bone_001"],
  head: "Bone_008",
  neck: "Bone_009",
  upperArms: { right: "Bone_013", left: "Bone_016" },
  forearms: { right: "Bone_012", left: "Bone_015" },
  claws: {
    right: [
      ["Bone_022", "Bone_021", "Bone_020"],
      ["Bone_025", "Bone_024", "Bone_023"],
      ["Bone_028", "Bone_027", "Bone_026"],
      ["Bone_031", "Bone_030", "Bone_029"],
      ["Bone_033", "Bone_032"],
    ],
    left: [
      ["Bone_036", "Bone_035", "Bone_034"],
      ["Bone_039", "Bone_038", "Bone_037"],
      ["Bone_042", "Bone_041", "Bone_040"],
      ["Bone_045", "Bone_044", "Bone_043"],
      ["Bone_047", "Bone_046"],
    ],
  },
  /** The spikes off its shoulders. */
  spikes: ["Bone_014", "Bone_017", "Bone_011"],
  /** Its trailing tail of smoke, root first. */
  tail: ["Bone_005", "Bone_004", "Bone_010", "Bone_019", "Bone_018"],
} as const;

export const X = new Vector3(1, 0, 0);
export const Y = new Vector3(0, 1, 0);
export const Z = new Vector3(0, 0, 1);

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
