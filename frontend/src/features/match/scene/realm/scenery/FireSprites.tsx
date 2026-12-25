"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { ShaderMaterial } from "three";
import { useDisposable } from "@/features/characters/shared/disposal";
import { uniform } from "@/features/shared/three/uniform";
import { useRealmMix } from "../mix/useRealmMix";
import { asColour, billboards, type Sprite } from "./billboards";

/** A simulated fire's frames, looping, read left to right and down (see docs/assets.md). */
const SHEET = "/textures/realm/flames.webp";
const [COLUMNS, ROWS] = [8, 4];
const FRAMES = COLUMNS * ROWS;
/** A frame's width for its height. */
const ASPECT = 128 / 240;
const FRAMES_PER_SECOND = 24;

const VERTEX = /* glsl */ `
  attribute vec4 aPlace;
  attribute float aSeed;
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vFrame;
  void main() {
    // Every fire at its own moment, pace and hand, so no two burn alike.
    vUv = vec2(aSeed > 0.5 ? 1.0 - uv.x : uv.x, uv.y);
    vFrame = mod(uTime * ${FRAMES_PER_SECOND.toFixed(1)} * (0.85 + fract(aSeed * 7.0) * 0.3) + aSeed * ${(FRAMES * 13).toFixed(1)}, ${FRAMES.toFixed(1)});
    // Standing on its foot and turned to the camera, leaning a little towards it when seen from above.
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 cameraUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 up = normalize(mix(vec3(0.0, 1.0, 0.0), cameraUp, 0.4));
    float height = aPlace.w * uOpacity;
    vec3 world = (modelMatrix * vec4(aPlace.xyz, 1.0)).xyz;
    world += right * position.x * height * ${(ASPECT * 1.15).toFixed(4)} + up * (position.y + 0.5) * height;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uFlames;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vFrame;
  vec3 frameAt(float index) {
    float i = mod(index, ${FRAMES.toFixed(1)});
    vec2 cell = vec2(mod(i, ${COLUMNS.toFixed(1)}), ${(ROWS - 1).toFixed(1)} - floor(i / ${COLUMNS.toFixed(1)}));
    return texture2D(uFlames, (cell + vUv) / vec2(${COLUMNS.toFixed(1)}, ${ROWS.toFixed(1)})).rgb;
  }
  void main() {
    float frame = floor(vFrame);
    vec3 fire = mix(frameAt(frame), frameAt(frame + 1.0), vFrame - frame);
    // Past 1 at its heart, so it blooms.
    vec3 color = fire * vec3(4.6, 4.0, 2.6) * uOpacity;
    // It shines over what's behind more than it covers it.
    gl_FragColor = vec4(color, min(1.0, fire.r * 1.1) * 0.75 * uOpacity);
  }
`;

/** Fires out of the cracks beside the track, in with the Inferno. */
export function HellFires({ fires }: { fires: readonly Sprite[] }) {
  const mix = useRealmMix();
  return <Fires fires={fires} level={() => mix.current.infernal} />;
}

const FULL = () => 1;

/** Simulated fires standing in the scene, in one draw; `level` (0 to 1) is read every frame. */
export function Fires({ fires, level = FULL }: { fires: readonly Sprite[]; level?: () => number }) {
  const material = useRef<ShaderMaterial>(null);
  const flames = useTexture(SHEET, asColour);
  const geometry = useDisposable(useMemo(() => billboards(fires), [fires]));
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uOpacity: { value: 0 }, uFlames: { value: flames } }),
    [flames],
  );
  useFrame(({ clock }) => {
    if (!material.current) return;
    uniform(material.current, "uTime").value = clock.elapsedTime;
    uniform(material.current, "uOpacity").value = level();
  });
  return (
    <mesh name="chamas" geometry={geometry} renderOrder={1}>
      <shaderMaterial
        ref={material}
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        uniforms={uniforms}
        transparent
        premultipliedAlpha
        depthWrite={false}
      />
    </mesh>
  );
}
