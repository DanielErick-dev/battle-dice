"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { AdditiveBlending, DoubleSide, type Group } from "three";
import { TILE_HEIGHT, TILE_SIZE, type Vec3 } from "@/features/shared/board/boardLayout";
import { useAge } from "@/features/shared/three/useAge";
import { DEFAULT_TIMINGS } from "@/features/shared/config";

/** It spins up, holds while the pull plays, and sinks away. */
const LIFE_SECONDS = (DEFAULT_TIMINGS.noticeMs * 2) / 1000;
const RINGS = 4;

/** A whirlpool opening on a tile: rings of water spinning faster towards the middle. */
export function Whirlpool({ position }: { position: Vec3 }) {
  const spin = useRef<Group>(null);
  const age = useAge();
  useFrame(({ clock }, delta) => {
    const node = spin.current;
    if (!node) return;
    const t = age(clock.elapsedTime) / LIFE_SECONDS;
    node.visible = t < 1;
    const grow = Math.min(1, t * 4) * (t > 0.8 ? (1 - t) / 0.2 : 1);
    node.scale.setScalar(Math.max(0.01, grow));
    node.children.forEach((ring, index) => {
      ring.rotation.z += delta * (2 + (RINGS - index) * 2.5);
    });
  });
  const [x, y, z] = position;
  return (
    <group ref={spin} position={[x, y + TILE_HEIGHT / 2 + 0.07, z]} rotation-x={-Math.PI / 2}>
      {Array.from({ length: RINGS }, (_, index) => {
        const outer = (TILE_SIZE * 0.75 * (index + 1)) / RINGS;
        return (
          <mesh key={index}>
            <ringGeometry args={[outer * 0.55, outer, 48, 1, 0, Math.PI * 1.5]} />
            <meshBasicMaterial
              color={index % 2 === 0 ? "#67e8f9" : "#fbbf24"}
              transparent
              opacity={0.75}
              blending={AdditiveBlending}
              depthWrite={false}
              side={DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
}
