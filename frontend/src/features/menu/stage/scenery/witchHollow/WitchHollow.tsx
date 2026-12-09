"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  Color,
  DodecahedronGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Mesh,
  type Sprite,
} from "three";
import { ABOVE_FLOOR, GROUND_RADIUS, taperedTube } from "../kit/geometry";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useNoiseTexture } from "../kit/textures";
import { BARK, paintHollowFloor, paintToadstoolCap, STONE } from "./textures";
import { useSoftDisc } from "../kit/matchAssets";
import { Cauldron } from "./Cauldron";
import { glowSprite } from "./glow";
import { MUSHROOMS, ROOTS, SPORE_GLOWS, stoneRing } from "./layout";

/** The Crimson Witch's stage: a forest clearing, roots, glowing toadstools, a ring of stones and a blood-red brew. */
export function WitchHollow() {
  const soil = useCanvasTexture({ size: 512, draw: paintHollowFloor, seed: 31, fadeFrom: 0.3 });
  const bark = useNoiseTexture(BARK);
  const stone = useNoiseTexture(STONE);
  const caps = useCanvasTexture({ size: 128, draw: paintToadstoolCap, seed: 5 });
  const disc = useSoftDisc();
  const materials = useMemo(
    () => ({
      floor: new MeshStandardMaterial({ map: soil, transparent: true, roughness: 1, depthWrite: false }),
      root: new MeshStandardMaterial({ map: bark, color: "#6b5444", roughness: 1, clippingPlanes: ABOVE_FLOOR }),
      stone: new MeshStandardMaterial({ map: stone, roughness: 0.95, flatShading: true }),
      stem: new MeshStandardMaterial({ color: "#d8cdb8", roughness: 0.8 }),
      cap: new MeshStandardMaterial({
        map: caps,
        roughness: 0.55,
        emissive: "#ff1f2e",
        emissiveMap: caps,
        emissiveIntensity: 0.35,
      }),
      glow: new MeshBasicMaterial({
        map: disc,
        color: "#ff1a2a",
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
      spore: glowSprite(disc, new Color("#ff3040"), 0.14),
    }),
    [soil, bark, stone, caps, disc],
  );
  useEffect(
    () => () =>
      Object.values(materials)
        .flat()
        .forEach((material) => material.dispose()),
    [materials],
  );
  const geometries = useMemo(
    () => ({
      roots: ROOTS.map(({ points, radius }) => taperedTube(points, radius, 0.85)),
      stone: new DodecahedronGeometry(1, 0),
    }),
    [],
  );
  useEffect(
    () => () =>
      Object.values(geometries)
        .flat()
        .forEach((geometry) => geometry.dispose()),
    [geometries],
  );
  const stones = useMemo(() => stoneRing(), []);
  const sigil = useRef<Mesh>(null);
  const spores = useRef<(Sprite | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (sigil.current) {
      (sigil.current.material as MeshBasicMaterial).opacity =
        0.14 + 0.07 * Math.sin(t * 1.4) + 0.03 * Math.sin(t * 3.7);
    }
    SPORE_GLOWS.forEach(({ size }, index) =>
      spores.current[index]?.scale.setScalar(size * (1 + 0.18 * Math.sin(t * 0.9 + index * 1.3))),
    );
  });

  return (
    <group>
      <mesh material={materials.floor} rotation-x={-Math.PI / 2} position-y={0.001} renderOrder={-1}>
        <circleGeometry args={[GROUND_RADIUS, 64]} />
      </mesh>
      <mesh ref={sigil} material={materials.glow} rotation-x={-Math.PI / 2} position-y={0.004} renderOrder={1}>
        <planeGeometry args={[1.25, 1.25]} />
      </mesh>
      {geometries.roots.map((geometry, index) => (
        <mesh key={index} geometry={geometry} material={materials.root} />
      ))}
      {stones.map(({ position, scale, turn }, index) => (
        <mesh
          key={index}
          geometry={geometries.stone}
          material={materials.stone}
          position={position}
          scale={scale}
          rotation-y={turn}
        />
      ))}
      {MUSHROOMS.map(({ x, z, cap, height, lean }) => (
        <group key={`${x}:${z}`} position={[x, 0, z]} rotation-z={lean}>
          <mesh material={materials.stem} position-y={height / 2}>
            <cylinderGeometry args={[cap * 0.22, cap * 0.32, height, 8]} />
          </mesh>
          <mesh material={materials.cap} position-y={height * 0.92} scale={[cap, cap * 0.62, cap]}>
            <sphereGeometry args={[1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
        </group>
      ))}
      {SPORE_GLOWS.map(({ x, z }, index) => (
        <sprite
          key={`${x}:${z}`}
          ref={(sprite) => {
            spores.current[index] = sprite;
          }}
          material={materials.spore}
          position={[x, 0.07, z]}
        />
      ))}
      <Cauldron />
    </group>
  );
}
