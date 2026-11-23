"use client";

import { useLayoutEffect, useMemo, useRef, useEffect } from "react";
import { ConeGeometry, MeshStandardMaterial, Object3D, type InstancedMesh } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { TILE_HEIGHT, TILE_SIZE, type Vec3 } from "@/features/shared/board/boardLayout";

/** Shards per tile, their height and how wide they spread over it. */
const SHARDS = 4;
const SHARD_HEIGHT = 0.9;
const SPREAD = TILE_SIZE * 0.32;
/** Room for every crystal on the board in one draw. */
const MAX_TILES = 64;

/** Bjorn's ice crystals: a cluster of glassy shards rising from each tile, drawn together. */
export function IceCrystalField({ positions }: { positions: readonly Vec3[] }) {
  const mesh = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => new ConeGeometry(0.12, SHARD_HEIGHT, 5), []);
  const material = useMemo(
    () =>
      new MeshStandardMaterial({
        color: "#bfefff",
        emissive: "#3aa6d8",
        emissiveIntensity: 0.6,
        roughness: 0.15,
        metalness: 0.1,
        transparent: true,
        opacity: 0.85,
        flatShading: true,
      }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => {
    const node = mesh.current;
    if (!node) return;
    const place = new Object3D();
    let index = 0;
    positions.slice(0, MAX_TILES).forEach(([x, y, z], tile) => {
      const random = seededRandom(tile * 31 + 7);
      for (let shard = 0; shard < SHARDS; shard++) {
        const scale = 0.6 + random() * 0.6;
        place.position.set(
          x + (random() - 0.5) * SPREAD * 2,
          y + TILE_HEIGHT / 2 + (SHARD_HEIGHT * scale) / 2,
          z + (random() - 0.5) * SPREAD * 2,
        );
        place.rotation.set((random() - 0.5) * 0.5, random() * Math.PI, (random() - 0.5) * 0.5);
        place.scale.setScalar(scale);
        place.updateMatrix();
        node.setMatrixAt(index++, place.matrix);
      }
    });
    node.count = index;
    node.instanceMatrix.needsUpdate = true;
  }, [positions]);
  return <instancedMesh ref={mesh} args={[geometry, material, MAX_TILES * SHARDS]} castShadow frustumCulled={false} />;
}
