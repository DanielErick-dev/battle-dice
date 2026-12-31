"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposable } from "../shared/disposal";
import { elementMaterial } from "./elementMaterials";
import { createChain, type Chain } from "./stream";
import { tubeGeometry, wrap } from "./tubeGeometry";

const NODES = 48;
/** How far up a figure it holds them, how high it arches between, and how thick it is. */
const HOLD = 1.5;
const ARCH = 1.3;
const RADIUS = 0.11;

/** A rope of water from one figure to another, flowing towards the one it drags along. */
export function WaterTether({ from, to }: { from: Vec3; to: Vec3 }) {
  const geometry = useDisposable(useMemo(() => tubeGeometry(NODES), []));
  const material = useDisposable(useMemo(() => elementMaterial("water", 0.07), []));
  const rope = useRef<Chain | null>(null);
  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const chain = (rope.current ??= createChain(NODES));
    for (let i = 0; i < NODES; i++) {
      const s = i / (NODES - 1);
      const slack = Math.sin(s * Math.PI);
      chain[i * 3] = from[0] + (to[0] - from[0]) * s + Math.sin(s * 13 + time * 3.1) * 0.09 * slack;
      chain[i * 3 + 1] =
        from[1] + (to[1] - from[1]) * s + HOLD + slack * ARCH + Math.sin(s * 17 + time * 4.3) * 0.08 * slack;
      chain[i * 3 + 2] = from[2] + (to[2] - from[2]) * s + Math.cos(s * 11 + time * 2.7) * 0.09 * slack;
    }
    // Thicker where a pulse of it runs down to him.
    wrap(geometry, chain, (s) => RADIUS * (0.75 + 0.45 * Math.max(0, Math.sin(s * 15 - time * 6))));
    uniform(material, "uTime").value = -time * 0.6;
  });
  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />;
}
