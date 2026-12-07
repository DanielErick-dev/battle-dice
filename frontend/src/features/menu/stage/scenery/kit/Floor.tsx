"use client";

import type { Material } from "three";
import { GROUND_RADIUS } from "./geometry";

/** The habitat's painted ground: drawn first, and without depth (its material's), so feet sinking into it still show. */
export function GroundDisc({ material, radius = GROUND_RADIUS }: { material: Material; radius?: number }) {
  return (
    <mesh material={material} rotation-x={-Math.PI / 2} position-y={0.001} renderOrder={-1}>
      <circleGeometry args={[radius, 64]} />
    </mesh>
  );
}
