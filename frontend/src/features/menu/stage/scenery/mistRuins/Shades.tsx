"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { ShaderMaterial, type Group, type Texture } from "three";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import { preloadProps, useFittedProp } from "../kit/matchAssets";
import { GLOW } from "../kit/materials";
import type { Struck } from "../kit/struck";
import { shadesAt } from "./haunting";
import { GATEWAY } from "./layout";

preloadProps(["wardenSpecters"]);

const HEIGHT = 1.35;

/** His three wraiths drifting out through the gate and up over his shoulders, thin as smoke. */
export function Shades({ struck }: { struck: Struck }) {
  const { geometry, material: flesh } = useFittedProp("wardenSpecters");
  const smoke = useMemo(() => shadeMaterial(flesh.map), [flesh.map]);
  useDisposables(smoke);
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.elapsedTime;
    const { come, shown } = shadesAt(struck());
    uniform(smoke, "uTime").value = t;
    uniform(smoke, "uShown").value = shown;
    group.current.position.set(Math.sin(t * 0.6) * 0.06, 0.1 + come * 0.85, GATEWAY.z - 0.05 + come * 0.25);
    group.current.scale.setScalar(HEIGHT * (0.65 + 0.5 * come));
  });
  return (
    <group ref={group}>
      <mesh geometry={geometry} material={smoke} renderOrder={1} />
    </group>
  );
}

function shadeMaterial(paint: Texture | null): ShaderMaterial {
  return new ShaderMaterial({
    ...GLOW,
    uniforms: { uTime: { value: 0 }, uShown: { value: 0 }, uPaint: { value: paint } },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vFacing, vEye, vAt;
      varying vec2 vUv;
      void main() {
        vAt = position;
        vUv = uv;
        // Loose as smoke towards the ground.
        float loose = 1.0 - smoothstep(-0.5, 0.25, position.y);
        vec3 at = position;
        at.x += sin(uTime * 1.7 + position.y * 9.0) * 0.05 * loose;
        at.z += cos(uTime * 1.3 + position.y * 7.0) * 0.04 * loose;
        vec4 seen = modelViewMatrix * vec4(at, 1.0);
        vFacing = normalMatrix * normal;
        vEye = -seen.xyz;
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uShown;
      uniform sampler2D uPaint;
      varying vec3 vFacing, vEye, vAt;
      varying vec2 vUv;
      ${GLSL_STEADY_NOISE}
      void main() {
        float edge = pow(1.0 - abs(dot(normalize(vFacing), normalize(vEye))), 1.7);
        float smoke = steadyNoise(vec2(vAt.x * 6.0, vAt.y * 5.0 - uTime * 0.7));
        // The model's own dark paint, lifted: hollow eyes and folds of cloth.
        float painted = smoothstep(0.0, 0.1, dot(texture2D(uPaint, vUv).rgb, vec3(0.3, 0.5, 0.2)));
        float lit = (0.06 + 0.5 * painted + 0.5 * edge) * (0.4 + 0.8 * smoke) * smoothstep(-0.6, 0.1, vAt.y) * uShown;
        vec3 colour = mix(vec3(0.1, 0.34, 0.62), vec3(0.7, 0.93, 1.0), edge) * lit * 0.6;
        float bright = max(colour.r, max(colour.g, colour.b));
        // The blend multiplies by the alpha again: the colour goes out at full strength.
        gl_FragColor = vec4(colour / max(bright, 0.001), min(1.0, bright));
      }`,
  });
}
