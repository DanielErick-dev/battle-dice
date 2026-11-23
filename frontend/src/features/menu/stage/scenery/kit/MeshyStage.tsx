"use client";

import type { ReactNode } from "react";
import { useFittedProp, type PropId } from "@/features/characters/core/props";

/** Where a Meshy habitat's own floor is, as shares of its height (measured from its up-facing surfaces). */
export interface StageFit {
  /** How tall it's drawn; its width follows. */
  height: number;
  /** Its standing floor, up from its base. */
  floor: number;
  /** The middle of its circle, off the model's own centre. */
  centreX?: number;
  centreZ?: number;
}

/** A Meshy habitat as the whole stage, sunk and shifted so the figure stands on its floor at its circle's middle. */
export function MeshyStage({ prop, fit, children }: { prop: PropId; fit: StageFit; children?: ReactNode }) {
  const model = useFittedProp(prop);
  const { height, floor, centreX = 0, centreZ = 0 } = fit;
  return (
    <>
      {children}
      <mesh
        geometry={model.geometry}
        material={model.material}
        position={[-height * centreX, -height * floor, -height * centreZ]}
        scale={height}
        castShadow
        receiveShadow
      />
    </>
  );
}
