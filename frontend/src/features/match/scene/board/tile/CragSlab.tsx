"use client";

import { useEffect, useMemo, type Ref } from "react";
import { MeshStandardMaterial } from "three";
import { useDisposable } from "@/features/characters/shared/disposal";
import type { SlabOutline } from "@/features/shared/board/slab";
import { withMoltenRock } from "../../realm/scenery/molten";
import { cragSlab } from "./crag";
import { outlineKey } from "./PathSlab";

/** Trodden rock, a little lighter than the land it stands on, so the way reads from afar. */
const TRODDEN = "#4f463f";

interface CragSlabProps {
  outline: SlabOutline;
  /** Sets how it's broken (see cragSlab). */
  seed: number;
  materialRef: Ref<MeshStandardMaterial>;
  /** What it lights up in when flashed or hovered (see TileMesh). */
  emissive: string;
}

/** One slab of hell's way: broken basalt with lava glowing at its foot. */
export function CragSlab({ outline, seed, materialRef, emissive }: CragSlabProps) {
  const key = outlineKey(outline);
  // The key stands for the outline.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geometry = useDisposable(useMemo(() => cragSlab(outline, [seed * 3.7, seed * 1.9]), [key, seed]));
  const material = useDisposable(
    useMemo(() => withMoltenRock(new MeshStandardMaterial({ color: TRODDEN, roughness: 0.92 })), []),
  );
  useEffect(() => void material.emissive.set(emissive), [material, emissive]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <primitive object={material} ref={materialRef} attach="material" />
    </mesh>
  );
}
