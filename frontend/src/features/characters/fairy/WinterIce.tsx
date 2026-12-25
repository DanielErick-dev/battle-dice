"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, MeshStandardMaterial, Object3D, type InstancedMesh } from "three";
import { TILE_HEIGHT, TILE_SIZE, type Vec3 } from "@/features/shared/board/boardLayout";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { SlabOutline } from "@/features/shared/board/slab";
import { useDisposables } from "../shared/disposal";
import { SNOW_CENTRE, snowBlanket } from "./snowBlanket";
import { CRYSTALS, iceClump } from "./snowCover";
import { snowMaterial } from "./snowMaterial";

const TILE_TOP = TILE_HEIGHT / 2;
const GROW_SECONDS = 0.6;

interface FrozenTile {
  tile: number;
  position: Vec3;
  /** The slab it covers (see BoardLayout.slab). */
  outline: SlabOutline;
  /** 0 fresh, towards 1 as hell's fire melts it away. */
  melt?: number;
}

/** Covers merged into one mesh and the rest instanced, since the ice can cover the whole path. */
export function WinterIce({
  tiles,
  color,
  capacity,
}: {
  tiles: readonly FrozenTile[];
  color: string;
  /** The most tiles that can ever freeze (the whole path), so the buffers never need to grow. */
  capacity: number;
}) {
  const assets = useMemo(() => {
    return {
      crystal: iceClump(),
      snow: snowMaterial({ color: "#d9e2ea", shade: "#9fd8ff", glow: 0.02 }),
      crystalMaterial: new MeshStandardMaterial({
        color: "#e0fbff",
        emissive: new Color(color).multiplyScalar(1.4),
        emissiveIntensity: 0.18,
        roughness: 0.12,
        transparent: true,
        opacity: 0.82,
      }),
    };
  }, [color]);
  useDisposables(assets);

  // Every cover in one mesh, rebuilt as the ice spreads.
  const covers = useMemo(() => {
    if (tiles.length === 0) return null;
    return mergeGeometries(
      tiles.map(({ outline, position: [x, y, z], melt = 0 }) => {
        return snowBlanket(outline, [x, z], 1 - melt * 0.8).translate(x, y + TILE_TOP, z);
      }),
    );
  }, [tiles]);
  useEffect(() => () => covers?.dispose(), [covers]);
  const crystals = useRef<InstancedMesh>(null);
  /** When each tile froze, so a newly frozen one snows in while the rest stay put. */
  const born = useRef(new Map<number, number>());
  const settled = useRef(false);
  const primed = useRef(false);
  const place = useMemo(() => new Object3D(), []);

  useEffect(() => {
    const seen = new Set(tiles.map(({ tile }) => tile));
    for (const tile of born.current.keys()) if (!seen.has(tile)) born.current.delete(tile);
    settled.current = false;
  }, [tiles]);

  useFrame(({ clock }) => {
    if (settled.current) return;
    const now = clock.elapsedTime;
    let growing = false;
    tiles.forEach(({ tile, position: [x, y, z], melt = 0 }, index) => {
      // Already frozen when the board first shows (a reload mid-winter): no snowing in.
      let start = born.current.get(tile);
      if (start === undefined) {
        start = primed.current ? now : -1;
        born.current.set(tile, start);
      }
      const grown = start < 0 ? 1 : Math.min(1, 0.05 + ((now - start) / GROW_SECONDS) * 0.95);
      const rise = grown * (1 - melt * 0.85);
      if (grown < 1) growing = true;
      const top = y + TILE_TOP;

      CRYSTALS.forEach(({ x: dx, z: dz, height, turn }, crystal) => {
        place.position.set(x + dx * TILE_SIZE, top + SNOW_CENTRE * rise, z + dz * TILE_SIZE);
        place.rotation.set(0, turn, 0);
        place.scale.setScalar(Math.max(0.001, height * rise));
        place.updateMatrix();
        crystals.current?.setMatrixAt(index * CRYSTALS.length + crystal, place.matrix);
      });
    });
    if (crystals.current) {
      crystals.current.count = tiles.length * CRYSTALS.length;
      crystals.current.instanceMatrix.needsUpdate = true;
      crystals.current.computeBoundingSphere();
    }
    primed.current = true;
    settled.current = !growing;
  });

  return (
    <group>
      {covers && <mesh geometry={covers} material={assets.snow} receiveShadow />}
      <instancedMesh ref={crystals} args={[assets.crystal, assets.crystalMaterial, capacity * CRYSTALS.length]} />
    </group>
  );
}
