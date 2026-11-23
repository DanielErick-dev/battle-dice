"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group, Mesh, MeshBasicMaterial } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { TILE_HEIGHT, type Vec3 } from "@/features/shared/board/boardLayout";
import { useAge } from "@/features/shared/three/useAge";

const LIFE_SECONDS = 1.4;
const PUFFS = 9;

/** The Shadow Warden slipping into (or out of) the dark, or his clone turning to smoke: puffs swelling and fading. */
export function ShadowSmoke({ position, seed }: { position: Vec3; seed: number }) {
  const group = useRef<Group>(null);
  const age = useAge();
  const puffs = useMemo(() => {
    const random = seededRandom(seed);
    return Array.from({ length: PUFFS }, () => ({
      x: (random() - 0.5) * 0.9,
      z: (random() - 0.5) * 0.9,
      rise: 0.6 + random() * 1.2,
      size: 0.25 + random() * 0.3,
    }));
  }, [seed]);
  useFrame(({ clock }) => {
    const node = group.current;
    if (!node) return;
    const t = age(clock.elapsedTime) / LIFE_SECONDS;
    node.visible = t < 1;
    node.children.forEach((child, index) => {
      const puff = puffs[index];
      if (!puff) return;
      const mesh = child as Mesh;
      mesh.position.set(puff.x * (1 + t), puff.rise * t + 0.4, puff.z * (1 + t));
      mesh.scale.setScalar(puff.size * (1 + t * 2.5));
      (mesh.material as MeshBasicMaterial).opacity = 0.7 * (1 - t);
    });
  });
  const [x, y, z] = position;
  return (
    <group ref={group} position={[x, y + TILE_HEIGHT / 2, z]}>
      {puffs.map((_, index) => (
        <mesh key={index}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshBasicMaterial
            color={index % 3 === 0 ? "#6d28d9" : "#111018"}
            transparent
            opacity={0.7}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}
