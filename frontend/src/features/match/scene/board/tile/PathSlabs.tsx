"use client";

import { useEffect, useMemo } from "react";
import { BufferAttribute, type BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useFittedProp } from "@/features/characters/core/props";
import type { SlabOutline } from "@/features/shared/board/slab";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { outlineKey, slabGeometry, slabMaterial } from "./PathSlab";
import { withSlabMask } from "./slabMaskShader";
import type { SlabMask } from "./slabMask";

/** One walkway slab of the merged road: its tile, where the tile stands and its outline in the tile's frame. */
export interface RoadSlab {
  tile: number;
  position: Vec3;
  outline: SlabOutline;
}

/** Every walkway slab in one draw; a tile raised or lit is left out (see slabMask) and drawn by its own TileMesh. */
export function PathSlabs({ slabs, mask }: { slabs: readonly RoadSlab[]; mask: SlabMask }) {
  const model = useFittedProp("pathSlab");
  const key = slabs
    .map(({ tile, position, outline }) => `${tile}@${position.join(",")}:${outlineKey(outline)}`)
    .join("|");
  const geometry = useMemo(
    () => mergedRoad(model, slabs),
    // The key stands for the slabs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [model, key],
  );
  useEffect(() => () => geometry?.dispose(), [geometry]);
  const material = useMemo(() => withSlabMask(slabMaterial(model.material), mask), [model.material, mask]);
  useEffect(() => () => material.dispose(), [material]);
  if (!geometry) return null;
  return <mesh name="estrada de lajes" geometry={geometry} material={material} receiveShadow />;
}

function mergedRoad(
  model: { geometry: BufferGeometry; size: readonly number[] },
  slabs: readonly RoadSlab[],
): BufferGeometry | null {
  if (slabs.length === 0) return null;
  const parts = slabs.map(({ tile, position, outline }) => {
    const part = slabGeometry(model, outline);
    part.translate(position[0], position[1], position[2]);
    part.setAttribute(
      "slabTile",
      new BufferAttribute(new Float32Array(part.getAttribute("position").count).fill(tile), 1),
    );
    return part;
  });
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}
