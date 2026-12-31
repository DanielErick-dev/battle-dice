"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { AdditiveBlending, type Mesh } from "three";
import { TILE_HEIGHT, TILE_SIZE, type Vec3 } from "@/features/shared/board/boardLayout";
import { NameTag } from "./NameTag";
import { useGlowColor } from "./glowColor";

/** The island's modelled walkway has stones standing proud of the tile's top. */
const OVER_THE_STONES = 0.12;

/** A tile picked for an ability, before it's confirmed: a ring in the pick's colour and its tag above. */
export function PickedTileMark({ position, tag, color }: { position: Vec3; tag: string; color: string }) {
  const ring = useRef<Mesh>(null);
  const glow = useGlowColor(color, 2);

  useFrame((_, delta) => {
    if (ring.current) ring.current.rotation.z += delta * 0.8;
  });

  return (
    <group position={[position[0], position[1] + TILE_HEIGHT / 2, position[2]]}>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={OVER_THE_STONES}>
        <ringGeometry args={[TILE_SIZE * 0.4, TILE_SIZE * 0.48, 6]} />
        <meshBasicMaterial
          color={glow}
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <NameTag text={tag} color={color} y={0.6} size={1.6} />
    </group>
  );
}
