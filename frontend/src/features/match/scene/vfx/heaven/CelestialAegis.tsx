"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  MeshStandardMaterial,
  Object3D,
  ShaderMaterial,
  type Group,
  type InstancedMesh,
  type Mesh,
} from "three";
import { useAge } from "@/features/shared/three/useAge";
import { uniform } from "@/features/shared/three/uniform";
import { approach, clamp01, smoothstep } from "@/features/characters/shared/easing";
import { useDisposable } from "@/features/characters/shared/disposal";
import { sunShieldGeometry } from "./sunShield";
import { AEGIS_FRAGMENT, AEGIS_VERTEX } from "./shaders";

const SHIELDS = 3;
const SIZE = 0.46;
const ORBIT = { reach: 1.12, winged: 1.75, height: 1.0, rate: 0.55 };
/** Seconds one shield takes to come down into the ring, and the wait between one and the next. */
const FALL_SECONDS = 0.55;
const FALL_GAP = 0.16;
const FALL_FROM = 4;
const HALO = { radius: 0.34, height: 2.32 };

/** Heavenly Aegis: golden sun shields circling the figure, a halo over it and light let down round its feet. */
export function CelestialAegis({ winged = false, seated }: { winged?: boolean; seated?: RefObject<boolean> }) {
  const root = useRef<Group>(null);
  const halo = useRef<Mesh>(null);
  const shown = useRef(1);
  const age = useAge();
  const geometry = useDisposable(useMemo(() => sunShieldGeometry(), []));
  const gold = useDisposable(
    useMemo(
      () =>
        new MeshStandardMaterial({
          color: "#f2bf4a",
          metalness: 0.75,
          roughness: 0.28,
          emissive: "#b8720e",
          emissiveIntensity: 0.55,
          side: DoubleSide,
        }),
      [],
    ),
  );
  const shields = useRef<InstancedMesh>(null);
  const veil = useDisposable(
    useMemo(
      () =>
        new ShaderMaterial({
          vertexShader: AEGIS_VERTEX,
          fragmentShader: AEGIS_FRAGMENT,
          uniforms: { uTime: { value: 0 }, uPower: { value: 0 } },
          transparent: true,
          depthWrite: false,
          side: DoubleSide,
          blending: AdditiveBlending,
        }),
      [],
    ),
  );
  const light = useMemo(() => new Color("#ffd97a").multiplyScalar(1.7), []);
  const placed = useMemo(() => new Object3D(), []);
  const reach = winged ? ORBIT.winged : ORBIT.reach;

  useFrame(({ clock }, delta) => {
    const life = age(clock.elapsedTime);
    shown.current = approach(shown.current, seated?.current ? 0 : 1, 8, delta);
    if (root.current) root.current.visible = shown.current > 0.01;
    for (let index = 0; index < SHIELDS; index++) {
      const landed = smoothstep(clamp01((life - index * FALL_GAP) / FALL_SECONDS));
      const angle = life * ORBIT.rate + (index / SHIELDS) * Math.PI * 2;
      const bob = Math.sin(life * 1.4 + index * 2.1) * 0.06;
      placed.position.set(
        Math.sin(angle) * reach,
        ORBIT.height + bob + (1 - landed) * FALL_FROM,
        Math.cos(angle) * reach,
      );
      // Facing outwards, spinning flat as they come down.
      placed.rotation.set(0, angle, (1 - landed) * 5, "YXZ");
      placed.scale.setScalar(Math.max(1e-3, SIZE * shown.current * Math.min(1, landed * 2)));
      placed.updateMatrix();
      shields.current?.setMatrixAt(index, placed.matrix);
    }
    if (shields.current) shields.current.instanceMatrix.needsUpdate = true;
    if (halo.current) {
      halo.current.position.y = HALO.height + Math.sin(life * 1.4) * 0.03;
      halo.current.rotation.z = Math.sin(life * 0.7) * 0.06;
      halo.current.scale.setScalar(Math.max(1e-3, shown.current * smoothstep(clamp01(life / 0.8))));
    }
    uniform(veil, "uTime").value = life;
    uniform(veil, "uPower").value = shown.current * smoothstep(clamp01(life / 0.6));
  });

  return (
    <group ref={root}>
      <instancedMesh ref={shields} args={[geometry, gold, SHIELDS]} frustumCulled={false} />
      <group ref={halo}>
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[HALO.radius, 0.022, 8, 48]} />
          <meshBasicMaterial color={light} toneMapped={false} />
        </mesh>
      </group>
      <mesh material={veil} position-y={1.05} renderOrder={2}>
        <cylinderGeometry args={[reach * 0.8, reach * 0.92, 2.1, 48, 1, true]} />
      </mesh>
    </group>
  );
}
