"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AdditiveBlending, ShapeGeometry, type MeshBasicMaterial } from "three";
import { TILE_HEIGHT } from "@/features/shared/board/boardLayout";
import { slabShape, type SlabOutline } from "@/features/shared/board/slab";
import { outlineKey } from "./PathSlab";

/** The band just inside the kerbs, and how high it lies so the walkway's stones don't poke through it. */
const BAND = { outer: 0.2, inner: 0.34 };
const OVER_THE_STONES = 0.1;
const GOLD = "#ffc65c";

/** A band of light round a modelled walkway tile that can be picked: its stones stay in sight. */
export function PickRim({ outline, seed }: { outline: SlabOutline; seed: number }) {
  const material = useRef<MeshBasicMaterial>(null);
  const key = outlineKey(outline);
  const geometry = useMemo(() => {
    const shape = slabShape(outline, BAND.outer);
    shape.holes.push(slabShape(outline, BAND.inner));
    return new ShapeGeometry(shape).rotateX(-Math.PI / 2);
    // The key stands for the outline.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ clock }) => {
    if (material.current) material.current.opacity = 0.6 + Math.sin(clock.elapsedTime * 4 - seed * 0.6) * 0.3;
  });
  return (
    <mesh geometry={geometry} position-y={TILE_HEIGHT / 2 + OVER_THE_STONES} renderOrder={2}>
      <meshBasicMaterial
        ref={material}
        color={GOLD}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  );
}
