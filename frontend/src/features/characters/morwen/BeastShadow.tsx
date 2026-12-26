"use client";

import { useSoftDisc } from "../shared/softDisc";

/** The soft dark patch a beast stands on, `size` across. */
export function BeastShadow({ size, y = 0.03 }: { size: number; y?: number }) {
  const disc = useSoftDisc();
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={y} renderOrder={-0.3} scale={size}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={disc}
        color="#000000"
        transparent
        opacity={0.42}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-3}
      />
    </mesh>
  );
}
