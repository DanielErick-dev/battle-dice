"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { ShaderMaterial } from "three";
import { useDisposable } from "@/features/characters/shared/disposal";
import { uniform } from "@/features/shared/three/uniform";
import { WATER_LEVEL } from "../../environment/island/terrain";
import { useRealmMix } from "../mix/useRealmMix";
import { asColour, billboards, type Sprite } from "./billboards";

/** Four clouds rendered as real volumes under the game's sun (two by two, see docs/assets.md). */
const SHEET = "/textures/realm/clouds.webp";
/** A cloud's height for its width, as in the sheet. */
const ASPECT = 320 / 512;

const VERTEX = /* glsl */ `
  const float SEA_LEVEL = ${WATER_LEVEL.toFixed(2)};
  attribute vec4 aPlace;
  attribute float aSeed;
  uniform float uTime;
  varying vec2 vUv;
  varying float vUp;
  varying float vAbove;
  void main() {
    float kind = floor(aSeed * 4.0);
    float flip = step(0.5, fract(aSeed * 8.0));
    vec2 inCell = vec2(mix(uv.x, 1.0 - uv.x, flip), uv.y);
    vUv = (inCell + vec2(mod(kind, 2.0), floor(kind / 2.0))) * 0.5;
    vUp = uv.y;
    vec3 middle = aPlace.xyz;
    middle.x += sin(uTime * 0.12 + aSeed * 40.0) * 0.5;
    middle.y += sin(uTime * 0.3 + aSeed * 23.0) * 0.1;
    vec4 view = modelViewMatrix * vec4(middle, 1.0);
    view.xy += position.xy * vec2(1.0, ${ASPECT.toFixed(4)}) * aPlace.w;
    vAbove = (inverse(viewMatrix) * view).y - SEA_LEVEL;
    gl_Position = projectionMatrix * view;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uClouds;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vUp;
  varying float vAbove;
  void main() {
    vec4 cloud = texture2D(uClouds, vUv);
    // Thinning out below, into the bank it lies in and the sea of clouds it rises from.
    float alpha = cloud.a * uOpacity * smoothstep(0.05, 0.4, vUp) * smoothstep(0.0, 1.4, vAbove);
    if (alpha < 0.01) discard;
    // Warm where the light falls, blue in the folds; under 1 so a bank of them never blooms.
    float light = smoothstep(0.2, 0.62, dot(cloud.rgb, vec3(0.333)));
    vec3 color = mix(vec3(0.45, 0.52, 0.7), vec3(1.0, 0.94, 0.86), light);
    gl_FragColor = vec4(color, alpha);
  }
`;

/** Banks of cloud round the promenade, always facing the camera, drifting a little; one draw. */
export function Clouds({ puffs }: { puffs: readonly Sprite[] }) {
  const mix = useRealmMix();
  const material = useRef<ShaderMaterial>(null);
  const clouds = useTexture(SHEET, asColour);
  const geometry = useDisposable(useMemo(() => billboards(puffs), [puffs]));
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uOpacity: { value: 0 }, uClouds: { value: clouds } }),
    [clouds],
  );

  useFrame(({ clock }) => {
    if (!material.current) return;
    uniform(material.current, "uTime").value = clock.elapsedTime;
    uniform(material.current, "uOpacity").value = mix.current.celestial;
  });

  return (
    <mesh geometry={geometry}>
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
