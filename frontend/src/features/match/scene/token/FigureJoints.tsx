import { useEffect } from "react";
import type { Object3D } from "three";
import { useBone } from "@/features/characters/core/bones";
import { figureJoints } from "./figureTrack";

/** Publishes a figure's hand and heart joints while it's mounted, for spells tied to them (the Enchantress's threads). */
export function FigureJoints({ id, figure }: { id: string; figure: Object3D }) {
  const hand = useBone(figure, "RightHand");
  const heart = useBone(figure, "Spine2");
  useEffect(() => {
    figureJoints.set(id, { hand, heart });
    return () => {
      if (figureJoints.get(id)?.hand === hand) figureJoints.delete(id);
    };
  }, [id, hand, heart]);
  return null;
}
