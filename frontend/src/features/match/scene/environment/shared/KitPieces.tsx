"use client";

import { useGLTF } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { bakedParts, tinted } from "./bakedPiece";
import { Instances, type Placed } from "./Instances";
import { KIT_URLS, type Kit, type KitItem } from "./kits";

/** Pieces of one kit, as many as given: one instanced mesh per kind of piece and material. */
export function KitPieces({
  kit,
  items,
  shadows = true,
  tint,
}: {
  kit: Kit;
  items: readonly KitItem[];
  shadows?: boolean;
  /** Multiplies their colours (rust on the wasteland's wrecks); as modelled without one. */
  tint?: string;
}) {
  const { scene } = useGLTF(KIT_URLS[kit]);
  const kinds = useMemo(() => {
    const byPiece = new Map<string, Placed[]>();
    for (const { piece, x, y, z, turn, scale } of items) {
      const list = byPiece.get(piece) ?? [];
      list.push({ x, y, z, turn, tilt: 0, size: scale });
      byPiece.set(piece, list);
    }
    return [...byPiece].flatMap(([piece, placed]) =>
      bakedParts(scene.getObjectByName(piece)).map((baked, part) => {
        const material = tint ? tinted(baked.material, tint) : baked.material;
        return {
          key: `${piece}:${part}`,
          placed,
          geometry: baked.geometry,
          material,
          own: material !== baked.material,
        };
      }),
    );
  }, [scene, items, tint]);
  useEffect(
    () => () =>
      kinds.forEach(({ geometry, material, own }) => {
        geometry.dispose();
        if (own) material.dispose();
      }),
    [kinds],
  );
  return (
    <group name="peças do kit (cidade)">
      {kinds.map(({ key, placed, geometry, material }) => (
        <Instances key={key} geometry={geometry} material={material} items={placed} shadows={shadows} />
      ))}
    </group>
  );
}
