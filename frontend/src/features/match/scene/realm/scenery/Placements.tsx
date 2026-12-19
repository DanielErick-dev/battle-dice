"use client";

import { useLayoutEffect, useRef } from "react";
import { Object3D, type BufferGeometry, type InstancedMesh, type Material } from "three";

/** Copies of one geometry, each set down by `place`, in one draw. */
export function Placements<T>({
  geometry,
  material,
  items,
  place,
  shadows = true,
}: {
  geometry: BufferGeometry;
  material: Material;
  items: readonly T[];
  /** Stable (module-level): a new one sets every copy down again. */
  place: (copy: Object3D, item: T) => void;
  shadows?: boolean;
}) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const node = mesh.current;
    if (!node) return;
    items.forEach((item, index) => {
      const copy = new Object3D();
      copy.rotation.order = "YXZ";
      place(copy, item);
      copy.updateMatrix();
      node.setMatrixAt(index, copy.matrix);
    });
    node.instanceMatrix.needsUpdate = true;
    node.computeBoundingSphere();
  }, [items, place]);
  if (items.length === 0) return null;
  return (
    <instancedMesh
      key={items.length}
      ref={mesh}
      args={[geometry, material, items.length]}
      castShadow={shadows}
      receiveShadow
    />
  );
}
