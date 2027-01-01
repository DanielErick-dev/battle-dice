import { useFrame } from "@react-three/fiber";
import type { Object3D } from "three";
import { useBone } from "@/features/characters/core/bones";
import { reachLimb } from "@/features/characters/core/reachLimb";
import { jawHolds } from "@/features/characters/morwen/jawHold";

/** The bitten leg goes where the wolf's jaws go, over whatever the clip does with it. */
export function CaughtLeg({ id, figure }: { id: string; figure: Object3D }) {
  const thigh = useBone(figure, "RightUpLeg");
  const shin = useBone(figure, "RightLeg");
  const foot = useBone(figure, "RightFoot");
  useFrame(() => {
    const hold = jawHolds.get(id);
    if (hold && hold.grip > 0 && thigh && shin && foot) reachLimb(thigh, shin, foot, hold.at, hold.grip);
  });
  return null;
}
