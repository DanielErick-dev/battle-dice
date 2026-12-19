"use client";

import { useGLTF } from "@react-three/drei";
import { useLayoutEffect, useRef } from "react";
import type { Group } from "three";
import { tinted } from "./bakedPiece";
import { KIT_URLS, type Kit, type KitItem } from "./kits";
import { batchPieces } from "./pieceBatches";

/** Pieces of one kit, as many as given, drawn together (see batchPieces). */
export function KitPieces({
  kit,
  items,
  shadows = true,
  tint,
}: {
  kit: Kit;
  items: readonly KitItem[];
  shadows?: boolean;
  /** Multiplied into the kit's own colours, to darken a batch (rusted wrecks). */
  tint?: string;
}) {
  const { scene } = useGLTF(KIT_URLS[kit]);
  const group = useRef<Group>(null);
  // Built in the effect, not memoized: a disposed BatchedMesh can't be drawn again, and StrictMode replays effects.
  useLayoutEffect(() => {
    const parent = group.current;
    if (!parent) return;
    const batches = batchPieces(scene, items).map((mesh) => {
      const own = tint ? tinted(mesh.material, tint) : null;
      if (own) mesh.material = own;
      mesh.castShadow = shadows;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return { mesh, own };
    });
    return () =>
      batches.forEach(({ mesh, own }) => {
        parent.remove(mesh);
        mesh.dispose();
        own?.dispose();
      });
  }, [scene, items, shadows, tint]);
  return <group ref={group} name="peças do kit (cidade)" />;
}
