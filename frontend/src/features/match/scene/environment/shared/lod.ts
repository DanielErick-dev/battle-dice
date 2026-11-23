"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, type RefObject } from "react";
import { Vector3, type BufferGeometry, type InstancedMesh } from "three";

/** Past this far from the camera a chunk of scenery swaps to its light stand-in (see the *Low props). */
export const LOD_DISTANCE = 30;
/** A little either side of the line, so a chunk on the edge doesn't flicker between the two. */
const LOD_MARGIN = 3;

/** Swaps the chunk's geometry for `low` while it's far from the camera; `low` null keeps the full one. */
export function useChunkLod(
  mesh: RefObject<InstancedMesh | null>,
  items: readonly { x: number; y: number; z: number }[],
  high: BufferGeometry,
  low: BufferGeometry | null,
): void {
  const centre = useMemo(() => {
    const sum = new Vector3();
    for (const item of items) sum.set(sum.x + item.x, sum.y + item.y, sum.z + item.z);
    return items.length > 0 ? sum.divideScalar(items.length) : sum;
  }, [items]);
  useFrame(({ camera }) => {
    const node = mesh.current;
    if (!node || !low) return;
    const far = camera.position.distanceTo(centre);
    const wanted =
      node.geometry === low
        ? far > LOD_DISTANCE - LOD_MARGIN
          ? low
          : high
        : far > LOD_DISTANCE + LOD_MARGIN
          ? low
          : high;
    if (node.geometry !== wanted) swapGeometry(node, wanted);
  });
}

// Outside the hook: the mesh is the scene's to change, not React state.
function swapGeometry(node: InstancedMesh, geometry: BufferGeometry): void {
  node.geometry = geometry;
}
