"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { MeshStandardMaterial, type Mesh } from "three";
import { useDisposables } from "@/features/characters/shared/disposal";
import { TILE_HEIGHT } from "@/features/shared/board/boardLayout";
import { spikeBed, spikeRubble } from "./spikeBed";

/** At rest the spikes stand sunk by this much; sprung, they shoot out to their full height and a little over. */
const REST_SINK = 0.16;
const SPRUNG_RISE = 0.12;
const RISE_RATE = 20;
const SETTLE_RATE = 2.2;

/** A trap tile's iron spikes, broken up through the stone: they shoot out when someone steps in. */
export function TrapSpikes({ sprung, heading }: { sprung: boolean; heading: number }) {
  const bed = useRef<Mesh>(null);
  const parts = useMemo(
    () => ({
      spikes: spikeBed(),
      rubble: spikeRubble(),
      iron: new MeshStandardMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.42, flatShading: true }),
      stone: new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }),
    }),
    [],
  );
  useDisposables(parts);

  useFrame((_, delta) => {
    if (!bed.current) return;
    const { position } = bed.current;
    const target = sprung ? SPRUNG_RISE : -REST_SINK;
    position.y += (target - position.y) * Math.min(1, delta * (sprung ? RISE_RATE : SETTLE_RATE));
  });
  return (
    <group position-y={TILE_HEIGHT / 2} rotation-y={-heading}>
      <mesh ref={bed} geometry={parts.spikes} material={parts.iron} position-y={-REST_SINK} castShadow />
      <mesh geometry={parts.rubble} material={parts.stone} receiveShadow />
    </group>
  );
}
