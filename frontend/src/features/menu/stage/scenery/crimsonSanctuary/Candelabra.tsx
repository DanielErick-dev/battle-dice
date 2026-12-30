"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { PointLight } from "three";
import { propPoint } from "@/features/characters/core/props";
import { FlameCard, Prop, usePropMesh } from "../kit/matchAssets";
import { flicker } from "../kit/motion";
import { gustAt } from "./petalWind";

/** The candles' tips, in the export's units. */
const WICKS: [number, number, number][] = [
  [0.003, 0.95, 0],
  [0.437, 0.696, -0.006],
  [-0.452, 0.688, -0.006],
  [-0.079, 0.564, 0.045],
  [-0.017, 0.564, -0.088],
  [0.038, 0.563, 0.083],
  [0.086, 0.558, -0.037],
];
const FLICKER = { slow: [0.12, 3.1], fast: [0.08, 13] } as const;
const LIGHT = 1.5;

/** A rose candelabra with live flames, lighting her side of the hall; a gust all but blows them out. */
export function Candelabra({ height, seed, turn }: { height: number; seed: number; turn: number }) {
  const { geometry, material } = usePropMesh("roseCandelabra");
  const light = useRef<PointLight>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (light.current) light.current.intensity = LIGHT * flicker(t, FLICKER, seed) * (1 - 0.55 * gustAt(t));
  });

  return (
    <group rotation-y={turn}>
      <Prop geometry={geometry} material={material} height={height} standing />
      <group position-y={height / 2}>
        {WICKS.map((wick, index) => (
          <FlameCard key={index} width={0.045 * height} position={propPoint(height, wick)} seed={seed * 7 + index} />
        ))}
        <pointLight ref={light} color="#ff9a4a" distance={3.2} decay={2} position={propPoint(height, [0, 0.9, 0.25])} />
      </group>
    </group>
  );
}
