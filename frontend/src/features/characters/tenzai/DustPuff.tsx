"use client";

import { Billboard } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh, MeshBasicMaterial } from "three";
import { useAge } from "@/features/shared/three/useAge";
import { jitter } from "../shared/hash";
import { useSoftDisc } from "../shared/softDisc";
import { clamp01, easeOut } from "./palette";

/** Dust kicked up off the ground in a ring, rolling outwards as it thins. */
export function DustPuff({
  count,
  radius,
  seconds,
  delay = 0,
}: {
  count: number;
  radius: number;
  seconds: number;
  delay?: number;
}) {
  const puffs = useRef<(Mesh | null)[]>([]);
  const disc = useSoftDisc();
  const age = useAge();
  useFrame(({ clock }) => {
    const t = age(clock.elapsedTime) - delay;
    puffs.current.forEach((puff, i) => {
      if (!puff?.parent) return;
      const life = clamp01(t / (seconds * (0.7 + jitter(i, 5) * 0.3)));
      puff.visible = t > 0 && life < 1;
      if (!puff.visible) return;
      const turn = (i / count) * Math.PI * 2 + jitter(i, 6);
      const out = radius * (0.7 + easeOut(life) * 0.9);
      puff.parent.position.set(Math.cos(turn) * out, 0.12 + life * 0.45 * jitter(i, 7), Math.sin(turn) * out);
      puff.scale.setScalar(0.4 + easeOut(life) * (0.7 + jitter(i, 8) * 0.6));
      (puff.material as MeshBasicMaterial).opacity = 0.34 * (1 - life) * Math.min(1, life * 8);
    });
  });
  return Array.from({ length: count }, (_, i) => (
    <Billboard key={i}>
      <mesh
        visible={false}
        ref={(mesh) => {
          puffs.current[i] = mesh;
        }}
      >
        <planeGeometry />
        <meshBasicMaterial map={disc} color="#8d7a62" transparent opacity={0} depthWrite={false} />
      </mesh>
    </Billboard>
  ));
}
