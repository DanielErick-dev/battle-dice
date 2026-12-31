"use client";

import { Sparkles } from "@/features/shared/three/Sparkles";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { Color, type MeshStandardMaterial } from "three";
import { TILE_HEIGHT, TILE_SIZE, type Vec3 } from "@/features/shared/board/boardLayout";
import { SQUARE_SLAB, type SlabOutline } from "@/features/shared/board/slab";
import { useAge, useTriggerAge } from "@/features/shared/three/useAge";
import { COVER_HEIGHT, COVER_Y, useCoverGeometry } from "../shared/tileCover";
import { BlackFire, type Fire } from "./BlackFire";
import { useEmberTexture } from "./embers";
import { FireLight } from "./FireLight";
import { swellAt } from "./slash";

const TILE_TOP = TILE_HEIGHT / 2;
/** Seconds it takes to catch. */
const CATCH_SECONDS = 0.7;

/** A tall fire in the middle and lower ones out to the edges: x, z, width (shares of the tile) and height. */
const FIRES: readonly Fire[] = (
  [
    [0, -0.05, 1.05, 2.1],
    [-0.24, -0.26, 0.75, 1.45],
    [0.26, -0.24, 0.72, 1.35],
    [-0.12, 0.08, 0.8, 1.7],
    [0.17, 0.1, 0.75, 1.5],
    [-0.32, 0.16, 0.6, 1.05],
    [0.34, 0.2, 0.55, 0.95],
    [-0.02, 0.26, 0.65, 1.1],
    [-0.2, 0.35, 0.45, 0.65],
    [0.2, 0.36, 0.45, 0.6],
  ] as const
).map(([x, z, width, height]) => ({
  at: [x * TILE_SIZE, COVER_HEIGHT - 0.05, z * TILE_SIZE],
  width: width * TILE_SIZE,
  height,
}));

/** How much taller her breeze blows it. */
const SWELL = 0.85;

/** Amaterasu on a tile; flares up as it's lit, and again at each new `breeze`. */
export function BlackFlameMark({
  position,
  color,
  outline = SQUARE_SLAB,
  breeze = null,
}: {
  position: Vec3;
  color: string;
  /** The slab it burns on (see BoardLayout.slab): the charred cover takes its shape. */
  outline?: SlabOutline;
  breeze?: number | null;
}) {
  const cover = useCoverGeometry(outline);
  const power = useRef(0);
  const ground = useRef<MeshStandardMaterial>(null);
  const age = useAge();
  const blown = useTriggerAge(breeze);
  // Lit after a breeze, it was never blown by it.
  const [before] = useState(breeze);
  const rim = useMemo(() => new Color(color), [color]);
  const embers = useEmberTexture();

  useFrame(({ clock }) => {
    const now = clock.elapsedTime;
    power.current =
      Math.min(1, age(now) / CATCH_SECONDS) *
      (1 + SWELL * (breeze === null || breeze === before ? 0 : swellAt(blown(now))));
    // The cracks breathe as the fire draws air through them.
    if (ground.current)
      ground.current.emissiveIntensity =
        (0.32 + Math.sin(now * 2.2) * 0.12 + Math.sin(now * 5.1) * 0.08) * power.current;
  });

  return (
    <group position={[position[0], position[1] + TILE_TOP, position[2]]}>
      <mesh geometry={cover} position-y={COVER_Y - COVER_HEIGHT / 2} receiveShadow>
        <meshStandardMaterial
          ref={ground}
          color="#0b0507"
          map={embers}
          emissive={rim}
          emissiveMap={embers}
          roughness={1}
        />
      </mesh>
      <group position-y={COVER_HEIGHT - 0.01}>
        <FireLight radius={TILE_SIZE * 1.15} power={power} />
      </group>
      <BlackFire fires={FIRES} power={power} renderOrder={2} />
      <Sparkles
        count={14}
        scale={[TILE_SIZE * 0.8, 1.7, TILE_SIZE * 0.8]}
        position-y={1}
        size={2.2}
        speed={1.4}
        color={color}
      />
    </group>
  );
}
