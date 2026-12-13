"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { DoubleSide, MeshStandardMaterial, SpriteMaterial, type Group } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { useDisposal } from "../kit/dispose";
import { FallingPetals } from "../kit/FallingPetals";
import { MeshyStage } from "../kit/MeshyStage";
import { PROP_HEIGHT, usePropMesh, useSoftDisc } from "../kit/matchAssets";
import { HOT_GLOW } from "../kit/materials";
import { spike } from "../kit/motion";
import type { Petal } from "../kit/petals";
import { petalGeometry } from "@/features/characters/shared/petal";

/** The sanctuary drawn this tall; its floor (the magic circle) sits 52.5% up its height. */
const STAGE_HEIGHT = 3.6;
/** One unit of the Meshy export (±1 on its longest side) in stage units. */
const UNIT = STAGE_HEIGHT / 1.534;
/** Its railing: how far out from her, and how high its top rail stands off the floor. */
const RAIL_RADIUS = 0.86 * UNIT;
const RAIL_TOP = 0.16 * UNIT;
/** Roses of her own along the front of the railing, swaying and breathing (the model's own can't move). */
const ROSES = [-2.3, -1.85, -1.35, -0.6, 0.55, 1.3, 1.8, 2.25];
const ROSE_SIZE = 0.2;
const PETALS = 30;
const PETAL_TOP = 2.2;
const BLOOD_GLOW = "#ff2448";

/** The Crimson Enchantress's stage: her floating astral sanctuary, its roses stirring and its circle beating. */
export function CrimsonSanctuary() {
  const rose = usePropMesh("crimsonRose");
  const disc = useSoftDisc();
  const materials = useMemo(
    () => ({
      glow: new SpriteMaterial({ map: disc, color: BLOOD_GLOW, opacity: 0.2, ...HOT_GLOW }),
      petal: new MeshStandardMaterial({ color: "#b3122f", roughness: 0.6, side: DoubleSide }),
    }),
    [disc],
  );
  useDisposal(materials);
  const geometries = useMemo(() => ({ petal: petalGeometry(0.035) }), []);
  useDisposal(geometries);
  const petals = useMemo(() => {
    const random = seededRandom(113);
    return Array.from({ length: PETALS }, (): Petal => {
      const angle = random() * Math.PI * 2;
      const radius = 0.5 + random() * RAIL_RADIUS;
      const spin = 0.8 + random() * 1.6;
      return {
        x: Math.sin(angle) * radius,
        z: Math.cos(angle) * radius,
        height: random() * PETAL_TOP,
        speed: 0.08 + random() * 0.08,
        phase: random() * Math.PI * 2,
        spin,
        flutter: { rate: spin, phase: 0 },
      };
    });
  }, []);
  const roses = useRef<(Group | null)[]>([]);
  const circle = useRef<Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // A slow heartbeat: two quick throbs, then rest; the roses and the circle beat with it.
    const beat = spike(t, 2.4, 0, 6) + 0.6 * spike(t, 2.4, -0.9, 6);
    materials.glow.setValues({ opacity: 0.12 + 0.3 * beat });
    if (circle.current) circle.current.scale.setScalar(1 + beat * 0.06);
    roses.current.forEach((node, index) => {
      if (!node) return;
      const phase = index * 1.7;
      node.rotation.z = Math.sin(t * 0.9 + phase) * 0.18;
      node.rotation.x = Math.sin(t * 0.7 + phase * 0.6) * 0.12;
      node.scale.setScalar((ROSE_SIZE / PROP_HEIGHT) * (1 + beat * 0.08));
    });
  });

  return (
    <MeshyStage prop="crimsonSanctuary" fit={{ height: STAGE_HEIGHT, floor: 0.525 }}>
      <group ref={circle} position-y={0.02}>
        <sprite material={materials.glow} scale={2.4} />
      </group>
      {ROSES.map((angle, index) => (
        <group
          key={angle}
          position={[Math.sin(angle) * RAIL_RADIUS, RAIL_TOP, Math.cos(angle) * RAIL_RADIUS]}
          rotation-y={angle}
        >
          <group ref={(node) => void (roses.current[index] = node)}>
            {/* Leaning out over the rail, its bloom up. */}
            <mesh geometry={rose.geometry} material={rose.material} position-y={ROSE_SIZE * 0.2} />
          </group>
        </group>
      ))}
      <FallingPetals geometry={geometries.petal} material={materials.petal} petals={petals} top={PETAL_TOP} />
    </MeshyStage>
  );
}
