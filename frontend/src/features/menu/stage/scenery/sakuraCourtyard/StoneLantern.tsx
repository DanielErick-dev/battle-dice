"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, SpriteMaterial, type Sprite } from "three";
import { useDisposables } from "@/features/characters/shared/disposal";
import { FlameCard, usePropMesh, useSoftDisc } from "../kit/matchAssets";
import { GLOW } from "../kit/materials";

/** The garden lantern's fire box spans y -0.05 to 0.3 of its ±1 height. */
const LANTERN_FIRE_FOOT = -0.02;
const LANTERN_FIRE_MIDDLE = 0.12;

/** The garden lantern at the front left, by the notebooks. */
const LANTERN = { x: -0.95, z: 0.12, height: 0.62 };

const HALO = new Color("#ffad5c");

/** The stone garden lantern, a flame burning in its fire box. */
export function StoneLantern() {
  const lantern = usePropMesh("akaneLantern");
  const scale = LANTERN.height / 2;
  return (
    <group position={[LANTERN.x, 0, LANTERN.z]} rotation-y={0.4}>
      <mesh geometry={lantern.geometry} material={lantern.material} scale={scale} position-y={scale} />
      <LanternFire
        position={[0, scale * (1 + LANTERN_FIRE_FOOT), 0]}
        width={0.05}
        seed={2}
        haloY={scale * (LANTERN_FIRE_MIDDLE - LANTERN_FIRE_FOOT)}
      />
    </group>
  );
}

/** A live flame with a warm glow round it; the glow shows through the lantern's stone, as light through paper would. */
function LanternFire({
  position,
  width,
  seed,
  haloY = width,
}: {
  position: [number, number, number];
  width: number;
  seed: number;
  haloY?: number;
}) {
  const disc = useSoftDisc();
  const halo = useRef<Sprite>(null);
  const materials = useMemo(
    () => ({ halo: new SpriteMaterial({ map: disc, color: HALO, opacity: 0.4, ...GLOW, depthTest: false }) }),
    [disc],
  );
  useDisposables(materials);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + seed;
    halo.current?.scale.setScalar(width * 7 * (1 + 0.12 * Math.sin(t * 9) + 0.08 * Math.sin(t * 23)));
  });
  return (
    <group position={position}>
      <FlameCard width={width} seed={seed} glow={1.3} />
      <sprite ref={halo} material={materials.halo} position-y={haloY} renderOrder={3} />
    </group>
  );
}
