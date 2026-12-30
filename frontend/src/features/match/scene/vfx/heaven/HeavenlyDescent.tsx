"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  DoubleSide,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  type Group,
  type InstancedMesh,
} from "three";
import { useAge } from "@/features/shared/three/useAge";
import { uniform } from "@/features/shared/three/uniform";
import { clamp01, smoothstep } from "@/features/characters/shared/easing";
import { useDisposable } from "@/features/characters/shared/disposal";
import { featherAt, FEATHERS } from "./feathers";
import { PILLAR_FRAGMENT, PILLAR_VERTEX, SEAL_FRAGMENT, SEAL_VERTEX } from "./shaders";

/** The whole show: the light comes down, holds, thins out; the feathers are the last to go. */
export const DESCENT_SECONDS = 3.4;
const DOWN_SECONDS = 0.35;
const HOLDS_UNTIL = 1.7;
const PILLAR_HEIGHT = 9;

/** A heaven card taking hold: a pillar of light from the sky, a sun drawn on the floor and feathers let fall. */
export function HeavenlyDescent() {
  const root = useRef<Group>(null);
  const age = useAge();
  const [pillar, seal] = useMemo(
    () =>
      [
        glowing(PILLAR_VERTEX, PILLAR_FRAGMENT, { uTime: 0, uPower: 0, uDown: 0 }),
        glowing(SEAL_VERTEX, SEAL_FRAGMENT, { uTime: 0, uPower: 0, uOpen: 0 }),
      ] as const,
    [],
  );
  useDisposable(pillar);
  useDisposable(seal);
  const feather = useDisposable(useMemo(() => featherGeometry(), []));
  const down = useDisposable(
    useMemo(
      () =>
        new MeshStandardMaterial({
          color: "#fffaf0",
          emissive: "#ffdf9a",
          emissiveIntensity: 0.45,
          roughness: 0.8,
          side: DoubleSide,
        }),
      [],
    ),
  );
  const feathers = useRef<InstancedMesh>(null);
  const placed = useMemo(() => new Object3D(), []);

  useFrame(({ clock }) => {
    const life = age(clock.elapsedTime);
    if (root.current) root.current.visible = life < DESCENT_SECONDS;
    if (life >= DESCENT_SECONDS) return;
    const power = 1 - smoothstep(clamp01((life - HOLDS_UNTIL) / 1.1));
    uniform(pillar, "uTime").value = life;
    uniform(pillar, "uPower").value = power;
    uniform(pillar, "uDown").value = clamp01(life / DOWN_SECONDS) * 1.15;
    uniform(seal, "uTime").value = life;
    uniform(seal, "uPower").value = power;
    uniform(seal, "uOpen").value = smoothstep(clamp01((life - DOWN_SECONDS * 0.7) / 0.6)) * 1.1;
    for (let index = 0; index < FEATHERS; index++) {
      const { position, rotation, size } = featherAt(index, life / DESCENT_SECONDS);
      placed.position.set(...position);
      placed.rotation.set(...rotation);
      placed.scale.setScalar(Math.max(1e-3, size));
      placed.updateMatrix();
      feathers.current?.setMatrixAt(index, placed.matrix);
    }
    if (feathers.current) feathers.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={root}>
      <mesh material={pillar} position-y={PILLAR_HEIGHT / 2} renderOrder={3}>
        <cylinderGeometry args={[1.25, 0.85, PILLAR_HEIGHT, 40, 1, true]} />
      </mesh>
      <mesh material={seal} rotation-x={-Math.PI / 2} position-y={0.04} renderOrder={2}>
        <planeGeometry args={[3, 3]} />
      </mesh>
      <instancedMesh ref={feathers} args={[feather, down, FEATHERS]} frustumCulled={false} />
    </group>
  );
}

function glowing(vertexShader: string, fragmentShader: string, values: Readonly<Record<string, number>>) {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: Object.fromEntries(Object.entries(values).map(([name, value]) => [name, { value }])),
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
  });
}

/** A curved blade of down, pointed at the tip and bowed along its quill. */
function featherGeometry(): PlaneGeometry {
  const geometry = new PlaneGeometry(1, 1, 2, 8);
  const at = geometry.getAttribute("position");
  for (let index = 0; index < at.count; index++) {
    const [x, y] = [at.getX(index), at.getY(index) + 0.5];
    const width = 0.3 * Math.sin(Math.PI * Math.min(1, y * 0.92 + 0.08)) ** 0.7;
    at.setXYZ(index, x * width + 0.12 * y * y, y - 0.5, 0.16 * Math.sin(Math.PI * y) - Math.abs(x) * width * 0.35);
  }
  geometry.computeVertexNormals();
  return geometry;
}
