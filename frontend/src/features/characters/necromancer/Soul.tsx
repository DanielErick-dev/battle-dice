"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, type Group, type Mesh, type MeshBasicMaterial } from "three";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { uniform } from "@/features/shared/three/uniform";
import { useAge } from "@/features/shared/three/useAge";
import { AdditiveMaterial } from "../shared/additive";
import { useDisposable } from "../shared/disposal";
import { easeOutCubic, ramp, smoothstep } from "../shared/easing";
import { useSoftDisc } from "../shared/softDisc";
import { DEAD_MS } from "./deadTiming";
import { SOUL_LIGHT } from "./graveLook";
import { soulFire } from "./soulFire";

const WIDTH = 0.95;
const HEIGHT = 1.9;
/** How high its tail hangs over the ground. */
const HOVER = 0.5;
const BORN = DEAD_MS.soul / 1000;
const DIVE_SECONDS = 0.45;
/** How much of its owner's colour tints the green. */
const OWNER_SHARE = 0.3;

interface SoulProps {
  at: Vec3;
  /** Where the body it tore loose from stands: null for one already floating there. */
  from: Vec3 | null;
  color: string;
  seed: number;
  /** Called back into the ground to get up in a skeleton. */
  diving?: boolean;
}

/** A soul wailing out of a fallen body, then drifting over the place until the dead are raised. */
export function Soul({ at, from, color, seed, diving = false }: SoulProps) {
  const root = useRef<Group>(null);
  const flame = useRef<Group>(null);
  const pool = useRef<Mesh>(null);
  const disc = useSoftDisc();
  const age = useAge();
  const fire = useDisposable(
    useMemo(() => {
      const made = soulFire(SOUL_LIGHT.clone().lerp(new Color(color), OWNER_SHARE).multiplyScalar(0.8));
      uniform(made, "uSeed").value = (seed * 0.37) % 1;
      return made;
    }, [color, seed]),
  );

  useFrame(({ clock, camera }) => {
    const node = root.current;
    if (!node || !flame.current) return;
    const now = clock.elapsedTime;
    const t = age(now);
    const phase = now * 0.9 + seed * 2.4;
    const free = from ? easeOutCubic(ramp(t, 0.12, BORN)) : 1;
    const gone = diving ? ramp(t, 0, DIVE_SECONDS) : 0;
    const start = from ?? at;
    node.position.set(
      start[0] + (at[0] - start[0]) * free + Math.sin(phase * 0.8) * 0.14 * free,
      start[1] + (at[1] - start[1]) * free + HOVER + Math.sin(phase) * 0.1 - gone ** 2 * (HEIGHT + HOVER),
      start[2] + (at[2] - start[2]) * free + Math.cos(phase * 0.6) * 0.14 * free,
    );
    node.rotation.y = Math.atan2(camera.position.x - node.position.x, camera.position.z - node.position.z);
    // Torn out long and thin, and the same again on its way down.
    const torn = from ? 1 - free : 0;
    const pull = Math.max(torn, gone);
    flame.current.scale.set((seed % 2 ? 1 : -1) * (1 - pull * 0.6), 1 + pull * 0.9, 1);
    uniform(fire, "uTime").value = now;
    uniform(fire, "uCry").value = Math.max(torn, 0.25 + 0.25 * Math.sin(phase * 1.7));
    uniform(fire, "uBright").value = smoothstep(Math.min(1, t * 5)) * (1 - gone ** 3) * (0.8 + torn * 0.4);
    if (pool.current) {
      pool.current.position.y = at[1] + 0.05 - node.position.y;
      (pool.current.material as MeshBasicMaterial).opacity = 0.16 * free * (1 - gone);
    }
  });

  return (
    <group ref={root}>
      <group ref={flame}>
        <mesh material={fire} position-y={HEIGHT / 2}>
          <planeGeometry args={[WIDTH, HEIGHT]} />
        </mesh>
      </group>
      <mesh ref={pool} rotation-x={-Math.PI / 2} renderOrder={1}>
        <planeGeometry args={[2.2, 2.2]} />
        <AdditiveMaterial map={disc} color={SOUL_LIGHT} opacity={0} />
      </mesh>
    </group>
  );
}
