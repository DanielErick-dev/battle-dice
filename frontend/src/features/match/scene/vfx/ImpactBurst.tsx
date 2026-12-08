"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  Color,
  Matrix4,
  Quaternion,
  Vector3,
  type Group,
  type InstancedMesh,
  type Mesh,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
} from "three";
import { FIGURE_HEIGHT } from "@/features/characters/core/figure";
import { jitter } from "@/features/characters/shared/hash";
import { useTriggerAge } from "@/features/shared/three/useAge";
import { itemAt } from "@/features/shared/collections/items";

const SECONDS = 0.8;
const WAVE_SECONDS = 0.35;
const FLASH_SECONDS = 0.16;
const PUFFS = 10;
/** Past 1.0 so it blooms. */
const WAVE_COLOR = new Color("#ffe2b8").multiplyScalar(2.2);
const FLASH_COLOR = new Color("#ffffff").multiplyScalar(3);

const placed = new Matrix4();
const spot = new Vector3();
const size = new Vector3();
const still = new Quaternion();

/** A hit landing at a figure's feet: a shockwave along the ground, kicked-up dust and a flash at its chest. Stays
 * mounted (pooled, compiled at load) and replays each time `trigger` changes. */
export function ImpactBurst({ trigger, strength }: { trigger: number | null; strength: number }) {
  const root = useRef<Group>(null);
  const wave = useRef<Mesh>(null);
  const waveMaterial = useRef<MeshBasicMaterial>(null);
  const flash = useRef<Mesh>(null);
  const flashMaterial = useRef<MeshBasicMaterial>(null);
  const dust = useRef<InstancedMesh>(null);
  const dustMaterial = useRef<MeshStandardMaterial>(null);
  const age = useTriggerAge(trigger);
  const puffs = useMemo(
    () =>
      Array.from({ length: PUFFS }, (_, index) => {
        const angle = (index / PUFFS) * Math.PI * 2 + jitter(index, 1) * 0.6;
        return { angle, reach: 0.9 + jitter(index, 2) * 0.8, lift: 0.25 + jitter(index, 3) * 0.4 };
      }),
    [],
  );

  useFrame(({ clock }) => {
    const seconds = age(clock.elapsedTime);
    const playing = seconds < SECONDS;
    if (root.current && root.current.visible !== playing) root.current.visible = playing;
    if (!playing) return;
    const scale = 0.6 + strength * 0.6;

    const w = Math.min(1, seconds / WAVE_SECONDS);
    wave.current?.scale.setScalar((0.4 + (1 - (1 - w) ** 3) * 2) * scale);
    if (waveMaterial.current) waveMaterial.current.opacity = (1 - w) ** 1.5;

    const f = Math.min(1, seconds / FLASH_SECONDS);
    flash.current?.scale.setScalar(Math.max(0.005, (0.25 + f * 0.9) * scale));
    if (flashMaterial.current) flashMaterial.current.opacity = (1 - f) ** 2;

    const d = seconds / SECONDS;
    const out = 1 - (1 - d) ** 3;
    const cloud = dust.current;
    if (cloud) {
      size.setScalar(Math.max(0.005, (0.12 + d * 0.22) * scale));
      const rise = Math.sin(Math.PI * Math.min(1, d * 1.4));
      for (let index = 0; index < PUFFS; index++) {
        const { angle, reach, lift } = itemAt(puffs, index);
        const away = reach * out * scale;
        spot.set(Math.cos(angle) * away, 0.12 + lift * rise, Math.sin(angle) * away);
        cloud.setMatrixAt(index, placed.compose(spot, still, size));
      }
      cloud.instanceMatrix.needsUpdate = true;
    }
    if (dustMaterial.current) dustMaterial.current.opacity = 0.55 * (1 - d) ** 1.5;
  });

  return (
    <group ref={root} visible={false}>
      <mesh ref={wave} rotation-x={-Math.PI / 2} position-y={0.06}>
        <ringGeometry args={[0.5, 0.62, 48]} />
        <meshBasicMaterial
          ref={waveMaterial}
          color={WAVE_COLOR}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={flash} position-y={FIGURE_HEIGHT * 0.5}>
        <sphereGeometry args={[0.5, 16, 12]} />
        <meshBasicMaterial
          ref={flashMaterial}
          color={FLASH_COLOR}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <instancedMesh ref={dust} args={[undefined, undefined, PUFFS]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial ref={dustMaterial} color="#8a7a66" roughness={1} transparent depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
