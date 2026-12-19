"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { ShaderMaterial } from "three";
import { useDisposable } from "@/features/characters/shared/disposal";
import { uniform } from "@/features/shared/three/uniform";
import { useRealmMix } from "../mix/useRealmMix";
import type { LinePoint } from "./centreLine";
import { LAKE_REACH, lavaLake } from "./hellLand";
import { CRUST_GLSL } from "./molten";

const VERTEX = /* glsl */ `
  attribute float aShore;
  varying vec2 vPlace;
  varying float vShore;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPlace = world.xz;
    vShore = aShore;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

/** Plates of crust drifting apart over the melt: whole and dark in places, torn open and bright in others. */
const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vPlace;
  varying float vShore;
  ${CRUST_GLSL}
  void main() {
    vec2 drift = vec2(uTime * 0.05, uTime * 0.085);
    vec2 p = crustBend(vPlace * 0.42 + drift);
    vec2 crust = crustPlate(p);
    float stir = crustNoise(vPlace * 0.16 - drift * 0.6) * 0.65 + crustNoise(vPlace * 0.43 + drift) * 0.35;
    // Hottest against the cliffs, skinned over towards its rim.
    float rim = smoothstep(${(LAKE_REACH - 3.2).toFixed(1)}, ${(LAKE_REACH - 0.6).toFixed(1)}, vShore + (stir - 0.5) * 2.0);
    float torn = smoothstep(0.35, 0.75, stir) * (1.0 - rim * 0.8);
    float width = mix(0.045, 0.34, torn);
    float gap = 1.0 - smoothstep(0.0, width, crust.x);
    float fine = crustNoise(vPlace * 3.1 + drift * 2.0) * 0.6 + crustNoise(vPlace * 8.3) * 0.4;
    float heat = clamp(gap * (0.55 + torn * 0.5) + torn * 0.22 * fine, 0.0, 1.0) * (1.0 - rim);
    vec3 skin = vec3(0.011, 0.007, 0.006) * (0.5 + fine + crust.y * 0.6);
    vec3 color = skin + crustHeat(heat) + vec3(0.16, 0.014, 0.002) * (0.4 + torn) * (1.0 - rim);
    float alpha = (1.0 - smoothstep(${(LAKE_REACH - 1.2).toFixed(1)}, ${LAKE_REACH.toFixed(1)}, vShore + (stir - 0.5) * 1.2)) * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
  }
`;

/** A lake of lava lapping the foot of hell's cliffs; the sea beyond it stays water. */
export function LavaLake({ line }: { line: readonly LinePoint[] }) {
  const mix = useRealmMix();
  const material = useRef<ShaderMaterial>(null);
  const geometry = useDisposable(useMemo(() => lavaLake(line), [line]));
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uOpacity: { value: 0 } }), []);
  useFrame(({ clock }) => {
    if (!material.current) return;
    uniform(material.current, "uTime").value = clock.elapsedTime;
    uniform(material.current, "uOpacity").value = mix.current.infernal;
  });
  return (
    <mesh name="lago de lava" geometry={geometry}>
      <shaderMaterial
        ref={material}
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
