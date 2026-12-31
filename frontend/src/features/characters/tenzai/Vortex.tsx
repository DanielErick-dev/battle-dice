"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group } from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useAge } from "@/features/shared/three/useAge";
import { useDisposable } from "../shared/disposal";
import { elementMaterial } from "./elementMaterials";
import { clamp01, easeOut } from "./palette";
import { createChain, thickness } from "./stream";
import { tubeGeometry, wrap } from "./tubeGeometry";

const NODES = 40;

/** A funnel of air `height` tall, opening upwards; it spins as long as it stands, or once if given `seconds`. */
export function Vortex({
  height,
  radius,
  arms = 3,
  seconds,
  speed = 7,
}: {
  height: number;
  radius: number;
  arms?: number;
  seconds?: number;
  speed?: number;
}) {
  const root = useRef<Group>(null);
  const geometry = useDisposable(useMemo(() => helix(height, radius), [height, radius]));
  const material = useDisposable(useMemo(() => elementMaterial("wind", 0), []));
  const age = useAge();
  useFrame(({ clock }) => {
    if (!root.current) return;
    const t = age(clock.elapsedTime);
    const life = seconds ? clamp01(t / seconds) : 0;
    root.current.visible = life < 1;
    root.current.rotation.y = -clock.elapsedTime * speed;
    const grown = easeOut(clamp01(t / 0.4));
    root.current.scale.set(0.4 + grown * 0.6 + life * 0.5, grown, 0.4 + grown * 0.6 + life * 0.5);
    uniform(material, "uTime").value = clock.elapsedTime;
    uniform(material, "uBright").value = grown * (1 - life * life);
  });
  return (
    <group ref={root}>
      {Array.from({ length: arms }, (_, arm) => (
        <mesh
          key={arm}
          geometry={geometry}
          material={material}
          rotation-y={(arm / arms) * Math.PI * 2}
          frustumCulled={false}
          renderOrder={3}
        />
      ))}
    </group>
  );
}

function helix(height: number, radius: number) {
  const chain = createChain(NODES);
  for (let i = 0; i < NODES; i++) {
    const up = i / (NODES - 1);
    const out = radius * (0.35 + 0.65 * up);
    chain.set([Math.cos(up * 8) * out, up * height, Math.sin(up * 8) * out], i * 3);
  }
  const geometry = tubeGeometry(NODES);
  wrap(geometry, chain, (along) => radius * 0.24 * thickness(along));
  return geometry;
}
