"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import {
  AdditiveBlending,
  DoubleSide,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  type Group,
  type InstancedMesh,
} from "three";
import { triggerClock } from "@/features/shared/three/triggerClock";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposable } from "../shared/disposal";
import { approach, clamp01 } from "../shared/easing";
import { mothAt, MOTHS } from "./moths";
import { MOTH_FRAGMENT, MOTH_VERTEX, SIGIL_FRAGMENT, SIGIL_VERTEX } from "./presenceShaders";

/** How strongly her circle burns: always a little, more on her turn, all of it as she calls a beast. */
const POWER = { resting: 0.16, active: 0.5, calling: 1.35 };
const CALL_SECONDS = 2.6;
const RADIUS = 1.35;

/** Morwen's own air: a circle of thorns and moons under her, and crimson moths that swarm when she summons. */
export function CrimsonPresence({
  active,
  call,
  shown,
}: {
  active: boolean;
  /** A fresh id per summoning. */
  call: number | null;
  /** 1 while her figure is drawn. */
  shown: RefObject<number>;
}) {
  const root = useRef<Group>(null);
  const moths = useRef<InstancedMesh>(null);
  const calls = useMemo(() => triggerClock(), []);
  const lastCall = useRef<number | null>(null);
  const power = useRef(0);
  const stir = useRef(0);
  /** Moth time: it runs faster while they are stirred, never jumping. */
  const flown = useRef(0);
  const placed = useMemo(() => new Object3D(), []);
  const sigil = useDisposable(
    useMemo(
      () =>
        new ShaderMaterial({
          vertexShader: SIGIL_VERTEX,
          fragmentShader: SIGIL_FRAGMENT,
          uniforms: { uTime: { value: 0 }, uPower: { value: 0 } },
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
        }),
      [],
    ),
  );
  const flat = useDisposable(useMemo(() => new PlaneGeometry(2.1, 2.1, 4, 1).rotateX(-Math.PI / 2), []));
  const wings = useDisposable(
    useMemo(
      () =>
        new ShaderMaterial({
          vertexShader: MOTH_VERTEX,
          fragmentShader: MOTH_FRAGMENT,
          uniforms: { uTime: { value: 0 }, uGlow: { value: 1 } },
          side: DoubleSide,
        }),
      [],
    ),
  );

  useFrame(({ clock }, frame) => {
    const delta = Math.min(frame, 0.05);
    // Latched by the clock: the signal itself is gone long before the show is over.
    const calling = clamp01(1 - calls.age(call ?? lastCall.current, clock.elapsedTime) / CALL_SECONDS);
    if (call !== null) lastCall.current = call;
    const visible = shown.current;
    if (root.current) root.current.visible = visible > 0.05;
    stir.current = approach(stir.current, calling > 0 ? 1 : 0, 3, delta);
    const wanted = Math.max(active ? POWER.active : POWER.resting, calling * POWER.calling);
    power.current = approach(power.current, wanted * visible, 5, delta);
    flown.current += delta * (1 + stir.current * 3.5);
    uniform(sigil, "uTime").value = flown.current;
    uniform(sigil, "uPower").value = power.current;
    uniform(wings, "uTime").value = clock.elapsedTime;
    uniform(wings, "uGlow").value = 0.9 + stir.current * 0.9;
    if (!moths.current) return;
    for (let index = 0; index < MOTHS; index++) {
      const { position, heading, size } = mothAt(index, flown.current, stir.current);
      placed.position.set(...position);
      placed.rotation.set(-0.25, heading, 0, "YXZ");
      placed.scale.setScalar(size * visible);
      placed.updateMatrix();
      moths.current.setMatrixAt(index, placed.matrix);
    }
    moths.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={root}>
      <mesh material={sigil} rotation-x={-Math.PI / 2} position-y={0.05} renderOrder={1}>
        <planeGeometry args={[RADIUS * 2, RADIUS * 2]} />
      </mesh>
      <instancedMesh ref={moths} args={[flat, wings, MOTHS]} frustumCulled={false} />
    </group>
  );
}
