"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, type RefObject } from "react";
import { BufferAttribute, Vector3, type BufferGeometry, type InstancedMesh } from "three";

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
  useLayoutEffect(() => {
    if (low) matchAttributes(high, low);
  }, [high, low]);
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

/**
 * Gives the stand-in every attribute the full geometry has (blank where it had none, e.g. `uv`), with the same item
 * size: the material then builds one program for both, instead of compiling a second one on the first swap.
 */
export function matchAttributes(high: BufferGeometry, low: BufferGeometry): void {
  for (const [name, attribute] of Object.entries(high.attributes)) {
    const own = low.getAttribute(name);
    if (own && own.itemSize === attribute.itemSize) continue;
    if (name === "normal") {
      low.computeVertexNormals();
      continue;
    }
    const values = new Float32Array(low.getAttribute("position").count * attribute.itemSize);
    // A missing colour is white (it multiplies), anything else blank; what the stand-in had is kept.
    if (name === "color") values.fill(1);
    if (own) {
      for (let index = 0; index < own.count; index++) {
        for (let part = 0; part < Math.min(own.itemSize, attribute.itemSize); part++) {
          values[index * attribute.itemSize + part] = own.getComponent(index, part);
        }
      }
    }
    low.setAttribute(name, new BufferAttribute(values, attribute.itemSize));
  }
  for (const name of Object.keys(low.attributes)) if (!(name in high.attributes)) low.deleteAttribute(name);
}
