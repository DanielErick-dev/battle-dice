"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, type Group, type PointLight } from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import { moonStone, useSoftDisc } from "../kit/matchAssets";
import type { Struck } from "../kit/struck";
import { boilAt, moonAt } from "./calling";
import { glowSprite } from "./glow";
import { MOON } from "./layout";

/** The Crimson Moon, low and dark behind her until her staff strikes; then it climbs and burns. */
export function BloodMoon({ struck }: { struck: Struck }) {
  const disc = useSoftDisc();
  const materials = useMemo(() => {
    const halo = glowSprite(disc, new Color("#ff1c10"), 0);
    return { stone: moonStone(), halo, shine: (opacity: number) => void (halo.opacity = opacity) };
  }, [disc]);
  useDisposables(materials.stone);
  useDisposables(materials.halo);
  const moon = useRef<Group>(null);
  const light = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    const since = struck();
    const risen = moonAt(since);
    const pulse = 1 + 0.06 * Math.sin(clock.elapsedTime * 1.7);
    uniform(materials.stone, "uPower").value = (0.16 + 0.62 * risen + 0.35 * boilAt(since)) * pulse;
    materials.shine((0.1 + 0.4 * risen) * pulse);
    if (moon.current) moon.current.position.y = MOON.low + (MOON.high - MOON.low) * risen;
    if (light.current) light.current.intensity = (1.2 + 6 * risen) * pulse;
  });
  return (
    <group ref={moon} position={[MOON.x, MOON.low, MOON.z]}>
      <mesh material={materials.stone} scale={MOON.radius}>
        <sphereGeometry args={[1, 48, 32]} />
      </mesh>
      <sprite material={materials.halo} position-z={-0.3} scale={MOON.radius * 4.2} />
      <pointLight ref={light} position={[0, 0.3, 0.95]} color="#ff2a1c" distance={3.4} decay={2} />
    </group>
  );
}
