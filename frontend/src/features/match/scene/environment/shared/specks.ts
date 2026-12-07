"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  type IUniform,
  NormalBlending,
  ShaderMaterial,
} from "three";

/** Where a speck effect's points start (x, y, z each) and a random seed each. */
export interface SpeckCloud {
  positions: number[];
  seeds: number[];
}

/** The points of a speck effect (embers, ash, leaves, eyes), rebuilt when the (memoised) cloud changes. */
export function useSpecksGeometry(cloud: SpeckCloud): BufferGeometry {
  const geometry = useMemo(() => {
    const result = new BufferGeometry();
    result.setAttribute("position", new Float32BufferAttribute(cloud.positions, 3));
    result.setAttribute("aSeed", new Float32BufferAttribute(cloud.seeds, 1));
    return result;
  }, [cloud]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

/** The points' shader, made once: additive glows blend, cut-out shapes (leaves, flakes) stay opaque and write depth. */
export function useSpecksMaterial(
  vertexShader: string,
  fragmentShader: string,
  uniforms: Record<string, IUniform>,
  look: "glow" | "cutout",
): ShaderMaterial {
  const [material] = useState(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
        transparent: look === "glow",
        depthWrite: look !== "glow",
        blending: look === "glow" ? AdditiveBlending : NormalBlending,
      }),
  );
  useEffect(() => () => material.dispose(), [material]);
  return material;
}
