"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { uniform } from "@/features/shared/three/uniform";
import { useFittedProp } from "../core/props";
import { FlameCard } from "../akane/FlameCard";
import { useDisposable } from "../shared/disposal";
import type { Element } from "@/game/domain/types";
import { elementMaterial } from "./elementMaterials";
import { Vortex } from "./Vortex";

/** A handful of the element, `size` across, floating: a stone, a ball of water, a flame, a small whirl of air. */
export function ElementCharm({ element, size, bright = false }: { element: Element; size: number; bright?: boolean }) {
  switch (element) {
    case "earth":
      return <Stone size={size} />;
    case "water":
      return <WaterOrb size={size} />;
    case "fire":
      return <FlameCard width={size * 1.15} position={[0, -size * 0.6, 0]} glow={bright ? 1.6 : 1.1} />;
    case "wind":
      return (
        <group position-y={-size * 0.6}>
          <Vortex height={size * 1.3} radius={size * 0.62} speed={bright ? 10 : 6} />
        </group>
      );
  }
}

function Stone({ size }: { size: number }) {
  const { geometry, material } = useFittedProp("tenzaiBoulder");
  return <mesh geometry={geometry} material={material} scale={size} position-y={-size / 2} castShadow />;
}

/** Water held together in the air, its skin never still. */
function WaterOrb({ size }: { size: number }) {
  const material = useDisposable(useMemo(() => elementMaterial("water", 0.32), []));
  useFrame(({ clock }) => {
    uniform(material, "uTime").value = clock.elapsedTime;
  });
  return (
    <mesh material={material} scale={size / 2} renderOrder={3}>
      <icosahedronGeometry args={[1, 5]} />
    </mesh>
  );
}
