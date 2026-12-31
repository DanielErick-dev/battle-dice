"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { MeshStandardMaterial, type BufferGeometry, type Group, type Material } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { TileId } from "@/game/domain/types";
import { TILE_HEIGHT, TILE_SIZE, type Vec3 } from "@/features/shared/board/boardLayout";
import type { SlabOutline } from "@/features/shared/board/slab";
import { Sparkles } from "@/features/shared/three/Sparkles";
import { useAge } from "@/features/shared/three/useAge";
import { useDisposable, useDisposables } from "../shared/disposal";
import { useGlowColor } from "../shared/glowColor";
import { SNOW_CENTRE, snowBlanket } from "./snowBlanket";
import { CRYSTALS, iceClump } from "./snowCover";
import { snowMaterial } from "./snowMaterial";

const TILE_TOP = TILE_HEIGHT / 2;
const GROW_SECONDS = 0.6;

/** The fairy's fresh white snow, or the violet snow of the Void when Zarek has taken it over. */
const LOOKS = {
  fairy: { snow: "#acb8c3", shade: "#9fd8ff", glow: 0, crystal: "#e0fbff", dust: "#e0f7ff" },
  void: { snow: "#c3aef0", shade: "#6d28d9", glow: 0.12, crystal: "#d9c8ff", dust: "#b794ff" },
} as const;

export interface SnowedTile {
  tile: TileId;
  position: Vec3;
  /** The slab it covers (see BoardLayout.slab): the snow takes its shape. */
  outline: SlabOutline;
}

/**
 * One owner's enchanted tiles, buried for good so nothing of what they were shows. Each snows in by itself, then joins
 * the others in one mesh of snow and one of ice, or a board full of them would cost dozens of draws.
 */
export function EnchantedSnow({
  tiles,
  color,
  look = "fairy",
}: {
  tiles: readonly SnowedTile[];
  color: string;
  look?: keyof typeof LOOKS;
}) {
  const tint = LOOKS[look];
  const glow = useGlowColor(color, 1.4);
  const materials = useMemo(
    () => ({
      snow: snowMaterial({ color: tint.snow, shade: tint.shade, glow: tint.glow }),
      ice: new MeshStandardMaterial({
        color: tint.crystal,
        emissive: glow,
        emissiveIntensity: 0.06,
        roughness: 0.12,
        transparent: true,
        opacity: 0.82,
      }),
    }),
    [tint, glow],
  );
  useDisposables(materials);
  const [settled, setSettled] = useState<readonly TileId[]>([]);
  // A tile that melted and is enchanted again snows in again.
  const standing = settled.filter((id) => tiles.some(({ tile }) => tile === id));
  if (standing.length < settled.length) setSettled(standing);
  const lying = tiles.filter(({ tile }) => settled.includes(tile));

  return (
    <>
      <Settled tiles={lying} {...materials} />
      {tiles
        .filter(({ tile }) => !settled.includes(tile))
        .map((fresh) => (
          <SnowingIn
            key={fresh.tile}
            place={fresh}
            {...materials}
            onSettled={() => setSettled((before) => [...before, fresh.tile])}
          />
        ))}
      {tiles.map(({ tile, position: [x, y, z] }) => (
        <Sparkles
          key={tile}
          count={14}
          scale={[TILE_SIZE * 0.9, 0.8, TILE_SIZE * 0.9]}
          position={[x, y + TILE_TOP + 0.45, z]}
          size={2.5}
          speed={0.3}
          color={tint.dust}
        />
      ))}
    </>
  );
}

interface SnowLook {
  snow: Material;
  ice: Material;
}

/** Everything that has finished falling, in two draws. */
function Settled({ tiles, snow, ice }: SnowLook & { tiles: readonly SnowedTile[] }) {
  const lying = tiles.map(({ tile }) => tile).join();
  const merged = useMemo(() => {
    if (tiles.length === 0) return null;
    const placed = (shape: (tile: SnowedTile) => BufferGeometry) =>
      mergeGeometries(
        tiles.map((tile) => shape(tile).translate(tile.position[0], tile.position[1] + TILE_TOP, tile.position[2])),
      );
    return { snow: placed(blanketOf), ice: placed(iceOnTile) };
    // The tiles never move, and the list is new with every move of the match.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lying]);
  useEffect(() => () => Object.values(merged ?? {}).forEach((geometry) => geometry.dispose()), [merged]);
  return (
    merged && (
      <>
        <mesh geometry={merged.snow} material={snow} receiveShadow />
        <mesh geometry={merged.ice} material={ice} castShadow />
      </>
    )
  );
}

function SnowingIn({ place, snow, ice, onSettled }: SnowLook & { place: SnowedTile; onSettled: () => void }) {
  const [x, y, z] = place.position;
  // Its place and slab don't change while it falls: the first ones stand.
  const [shapes] = useState(() => ({ blanket: blanketOf(place), clumps: iceOnTile() }));
  useDisposable(shapes.blanket);
  useDisposable(shapes.clumps);
  const root = useRef<Group>(null);
  const age = useAge();
  const done = useRef(false);
  useFrame(({ clock }) => {
    const grown = Math.min(1, 0.05 + (age(clock.elapsedTime) / GROW_SECONDS) * 0.95);
    root.current?.scale.setY(grown);
    if (grown < 1 || done.current) return;
    done.current = true;
    onSettled();
  });
  return (
    <group ref={root} position={[x, y + TILE_TOP, z]} scale-y={0.05}>
      <mesh geometry={shapes.blanket} material={snow} receiveShadow />
      <mesh geometry={shapes.clumps} material={ice} castShadow />
    </group>
  );
}

const blanketOf = ({ outline, position: [x, , z] }: SnowedTile) => snowBlanket(outline, [x, z]);

/** A tile's two clumps of ice, in its own frame. */
function iceOnTile(): BufferGeometry {
  const clumps = CRYSTALS.map(({ x, z, height, turn }) =>
    iceClump()
      .scale(height, height, height)
      .rotateY(turn)
      .translate(x * TILE_SIZE, SNOW_CENTRE, z * TILE_SIZE),
  );
  const both = mergeGeometries(clumps);
  clumps.forEach((clump) => clump.dispose());
  return both;
}
