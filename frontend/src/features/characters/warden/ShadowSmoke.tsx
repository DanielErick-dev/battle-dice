"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group, Sprite } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { TILE_HEIGHT, type Vec3 } from "@/features/shared/board/boardLayout";
import { useAge } from "@/features/shared/three/useAge";
import { useSmokeTexture } from "../alchemist/vialTextures";

const LIFE_SECONDS = 1.4;
const PUFFS = 14;
const DARK = "#14111c";

/** The Shadow Warden slipping into (or out of) the dark, or his clone turning to smoke: puffs swelling and fading. */
export function ShadowSmoke({ position, seed, tint = "#4c2a86" }: { position: Vec3; seed: number; tint?: string }) {
  const smoke = useSmokeTexture();
  const group = useRef<Group>(null);
  const age = useAge();
  const puffs = useMemo(() => {
    const random = seededRandom(seed);
    return Array.from({ length: PUFFS }, () => ({
      x: (random() - 0.5) * 0.9,
      z: (random() - 0.5) * 0.9,
      rise: 0.6 + random() * 1.2,
      size: 0.7 + random() * 0.6,
      turn: random() * Math.PI * 2,
      spin: (random() - 0.5) * 1.6,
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
      const sprite = child as Sprite;
      sprite.position.set(puff.x * (1 + t), puff.rise * t + 0.4, puff.z * (1 + t));
      sprite.scale.setScalar(puff.size * (1 + t * 1.8));
      sprite.material.rotation = puff.turn + puff.spin * t;
      sprite.material.opacity = 0.85 * Math.min(1, t * 12) * (1 - t);
    });
  });
  const [x, y, z] = position;
  return (
    <group ref={group} position={[x, y + TILE_HEIGHT / 2, z]}>
      {puffs.map((_, index) => (
        <sprite key={index}>
          <spriteMaterial
            map={smoke}
            color={index % 3 === 0 ? tint : DARK}
            transparent
            opacity={0}
            depthWrite={false}
          />
        </sprite>
      ))}
    </group>
  );
}
