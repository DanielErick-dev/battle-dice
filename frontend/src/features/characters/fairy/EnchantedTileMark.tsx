"use client";

import { Sparkles } from "@/features/shared/three/Sparkles";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { type Group } from "three";
import { TILE_HEIGHT, TILE_SIZE, type Vec3 } from "@/features/shared/board/boardLayout";
import { SQUARE_SLAB, type SlabOutline } from "@/features/shared/board/slab";
import { useAge } from "@/features/shared/three/useAge";
import { SNOW_CENTRE, snowBlanket } from "./snowBlanket";
import { useDisposable } from "../shared/disposal";
import { CRYSTALS, iceClump } from "./snowCover";
import { snowMaterial } from "./snowMaterial";
import { useGlowColor } from "../shared/glowColor";

const TILE_TOP = TILE_HEIGHT / 2;

/** The fairy's fresh white snow, or the violet snow of the Void when Zarek has taken it over. */
const LOOKS = {
  fairy: { snow: "#d9e2ea", shade: "#9fd8ff", glow: 0.02, crystal: "#e0fbff", dust: "#e0f7ff" },
  void: { snow: "#c3aef0", shade: "#6d28d9", glow: 0.22, crystal: "#d9c8ff", dust: "#b794ff" },
} as const;

/** Buried for good so nothing of what the tile was shows; snows in as it's enchanted. */
export function EnchantedTileMark({
  position,
  color,
  outline = SQUARE_SLAB,
  look = "fairy",
}: {
  position: Vec3;
  color: string;
  look?: keyof typeof LOOKS;
  /** The slab it covers (see BoardLayout.slab): the snow takes its shape. */
  outline?: SlabOutline;
}) {
  const key = outline.map(([x, z]) => `${x.toFixed(3)},${z.toFixed(3)}`).join(";");
  const cover = useDisposable(
    // The key stands for the outline and the tile's place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useMemo(() => snowBlanket(outline, [position[0], position[2]]), [key, position[0], position[2]]),
  );
  const root = useRef<Group>(null);
  const tint = LOOKS[look];
  const material = useDisposable(
    useMemo(() => snowMaterial({ color: tint.snow, shade: tint.shade, glow: tint.glow }), [tint]),
  );
  const clump = useDisposable(useMemo(() => iceClump(), []));
  const glow = useGlowColor(color, 1.4);
  const age = useAge();

  useFrame(({ clock }) => {
    const t = age(clock.elapsedTime);
    root.current?.scale.set(1, Math.min(1, 0.05 + t * 1.6), 1);
  });

  return (
    <group ref={root} position={[position[0], position[1] + TILE_TOP, position[2]]}>
      <mesh geometry={cover} material={material} receiveShadow />
      {CRYSTALS.map(({ x, z, height, turn }) => (
        <mesh
          key={`${x}:${z}`}
          geometry={clump}
          position={[x * TILE_SIZE, SNOW_CENTRE, z * TILE_SIZE]}
          rotation-y={turn}
          scale={height}
          castShadow
        >
          <meshStandardMaterial
            color={tint.crystal}
            emissive={glow}
            emissiveIntensity={0.18}
            roughness={0.12}
            transparent
            opacity={0.82}
          />
        </mesh>
      ))}
      <Sparkles
        count={14}
        scale={[TILE_SIZE * 0.9, 0.8, TILE_SIZE * 0.9]}
        position-y={0.45}
        size={2.5}
        speed={0.3}
        color={tint.dust}
      />
    </group>
  );
}
