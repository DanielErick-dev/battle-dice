"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { AdditiveBlending, Color, CylinderGeometry, MeshStandardMaterial, SphereGeometry, SpriteMaterial } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { useDisposables } from "@/features/characters/shared/disposal";
import { Scattered } from "../kit/Scattered";
import { useSoftDisc } from "../kit/matchAssets";
import { MUSHROOM_CLUSTERS } from "./layout";

const SPORE = new Color("#7dffc4");

/** Clusters of mushrooms glowing by turns. */
export function Mushrooms() {
  const disc = useSoftDisc();
  const materials = useMemo(
    () => ({
      stem: new MeshStandardMaterial({ color: "#d8e8d0", emissive: "#3a6650", emissiveIntensity: 0.5 }),
      cap: new MeshStandardMaterial({ color: "#7fe0bd", emissive: SPORE, emissiveIntensity: 0.6, toneMapped: false }),
      halo: new SpriteMaterial({
        map: disc,
        color: SPORE,
        opacity: 0.22,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    }),
    [disc],
  );
  useDisposables(materials);
  const shapes = useMemo(
    () => ({
      stem: new CylinderGeometry(0.24, 0.36, 1, 7).translate(0, 0.5, 0),
      cap: new SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    }),
    [],
  );
  useDisposables(shapes);
  const { stems, caps } = useMemo(() => {
    const random = seededRandom(43);
    const grown = MUSHROOM_CLUSTERS.flatMap(({ x, z, count }) =>
      Array.from({ length: count }, (_, index) => ({
        x: x + (index ? (random() - 0.5) * 0.13 : 0),
        z: z + (index ? (random() - 0.5) * 0.1 : 0),
        height: index ? 0.03 + random() * 0.04 : 0.085,
        wide: index ? 0.014 + random() * 0.014 : 0.032,
        lean: (random() - 0.5) * 0.5,
      })),
    );
    return {
      stems: grown.map(({ x, z, height, wide, lean }) => ({ x, z, lean, size: [wide, height, wide] as const })),
      caps: grown.map(({ x, z, height, wide, lean }) => ({
        x: x - Math.sin(lean) * height,
        y: Math.cos(lean) * height,
        z,
        lean,
        size: [wide, wide * 0.62, wide] as const,
      })),
    };
  }, []);
  useFrame(({ clock }) => {
    const pulse = Math.sin(clock.elapsedTime * 1.3);
    materials.cap.setValues({ emissiveIntensity: 0.6 + 0.2 * pulse });
    materials.halo.setValues({ opacity: 0.18 + 0.07 * pulse });
  });
  return (
    <>
      <Scattered geometry={shapes.stem} material={materials.stem} things={stems} />
      <Scattered geometry={shapes.cap} material={materials.cap} things={caps} />
      {MUSHROOM_CLUSTERS.map(({ x, z }) => (
        <sprite key={`${x}:${z}`} material={materials.halo} position={[x, 0.05, z]} scale={0.32} />
      ))}
    </>
  );
}
