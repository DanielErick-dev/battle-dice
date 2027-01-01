"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group, Vector3 } from "three";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { uniform } from "@/features/shared/three/uniform";
import { useAge } from "@/features/shared/three/useAge";
import { useDisposable } from "../shared/disposal";
import { ramp, smoothstep } from "../shared/easing";
import { SOUL_LIGHT } from "./graveLook";
import { GraveBurst } from "./GraveBurst";
import { soulFire } from "./soulFire";

const SPIRIT = { width: 1.5, height: 2.9 };
/** Out of the falling bones, and back into the ground where the next body lies. */
const LEAVES_AT = 0.45;
const ARRIVES_WITHIN = 0.6;

interface NewBodyProps {
  playerId: string;
  figures: ReadonlyMap<string, Vector3>;
  phase: "fall" | "rise";
  from: Vec3;
  to: Vec3;
}

/** The Necromancer leaves a body that falls to bones, flies as a soul, and claws his way up in another. */
export function NewBody({ playerId, figures, phase, from, to }: NewBodyProps) {
  const spirit = useRef<Group>(null);
  const age = useAge();
  const arrivedAt = useRef<number | null>(null);
  const fire = useDisposable(useMemo(() => soulFire(SOUL_LIGHT), []));

  useFrame(({ clock: { elapsedTime: now }, camera }) => {
    const node = spirit.current;
    const at = figures.get(playerId);
    if (!node || !at) return;
    const t = age(now);
    if (phase === "rise" && Math.hypot(at.x - to[0], at.z - to[2]) < ARRIVES_WITHIN) arrivedAt.current ??= now;
    const landed = arrivedAt.current === null ? 0 : ramp(now, arrivedAt.current, 0.35);
    node.position.set(at.x, at.y + 0.7 - landed * 2.4, at.z);
    node.rotation.y = Math.atan2(camera.position.x - at.x, camera.position.z - at.z);
    const out = smoothstep(ramp(t, LEAVES_AT, 0.5));
    node.scale.set(0.7 + 0.3 * out, 0.4 + 0.6 * out + landed * 0.5, 1);
    uniform(fire, "uTime").value = now * 1.6;
    uniform(fire, "uCry").value = 1;
    uniform(fire, "uBright").value = out * (1 - landed) * 1.3;
  });

  return (
    <>
      <group ref={spirit}>
        <mesh material={fire} position-y={SPIRIT.height / 2}>
          <planeGeometry args={[SPIRIT.width, SPIRIT.height]} />
        </mesh>
      </group>
      <GraveBurst at={from} size={1.25} bones={16} delay={0.05} />
      {phase === "rise" && <GraveBurst at={to} size={1.35} bones={7} delay={0.85} />}
    </>
  );
}
