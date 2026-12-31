"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { PlaneGeometry } from "three";
import { useDisposables } from "@/features/characters/shared/disposal";
import { curtainMaterial, hang } from "./curtainMaterial";

const FOLDS = 5;

/**
 * One velvet curtain from a column at its origin across `width` of an arch, to the left or right (`side`). `openness`
 * is read every frame: 0 drawn, 1 tied back.
 */
export function Curtain({
  width,
  spring,
  top,
  side,
  openness,
}: {
  width: number;
  /** The arch's height over the column and over the curtain's free edge. */
  spring: number;
  top: number;
  side: 1 | -1;
  openness: () => number;
}) {
  const cloth = useMemo(
    () => ({ geometry: new PlaneGeometry(1, 1, 72, 28), ...curtainMaterial([width, spring, top, FOLDS], side, 0) }),
    [width, spring, top, side],
  );
  const { geometry, material, uniforms } = cloth;
  useDisposables(useMemo(() => ({ geometry, material }), [geometry, material]));

  useFrame(({ clock }) => {
    hang(uniforms, clock.elapsedTime, openness());
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}
