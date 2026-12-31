"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { ShaderMaterial, type PointLight } from "three";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import { GLOW } from "../kit/materials";
import type { Struck } from "../kit/struck";
import { awakeAt } from "./haunting";
import { GATEWAY } from "./layout";

/** The veil in the arch behind him: cold light curling in on itself, brightest as the dead come through. */
export function Gateway({ struck }: { struck: Struck }) {
  const veil = useMemo(() => veilMaterial(), []);
  useDisposables(veil);
  const light = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    const awake = awakeAt(struck());
    uniform(veil, "uTime").value = clock.elapsedTime;
    uniform(veil, "uAwake").value = awake;
    if (light.current) light.current.intensity = awake * (3.4 + 0.5 * Math.sin(clock.elapsedTime * 2.3));
  });
  return (
    <group position={[GATEWAY.x, GATEWAY.y, GATEWAY.z]}>
      <mesh material={veil} renderOrder={-1}>
        <planeGeometry args={[GATEWAY.wide, GATEWAY.high]} />
      </mesh>
      <pointLight ref={light} position={[0, 0.1, 0.25]} color="#66c4ff" distance={3} decay={2} />
    </group>
  );
}

function veilMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    ...GLOW,
    uniforms: { uTime: { value: 0 }, uAwake: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uAwake;
      varying vec2 vAt;
      ${GLSL_STEADY_NOISE}
      void main() {
        float reach = length(vAt);
        float wound = 2.4 * (1.0 - reach) - uTime * 0.3;
        vec2 curl = mat2(cos(wound), -sin(wound), sin(wound), cos(wound)) * vAt;
        float smoke = steadyNoise(curl * 2.6 + uTime * 0.12) * 0.6 + steadyNoise(curl * 6.0 - uTime * 0.2) * 0.4;
        float inside = smoothstep(1.0, 0.55, reach);
        float lit = inside * (0.12 + smoothstep(0.35, 0.85, smoke)) * uAwake;
        vec3 colour = mix(vec3(0.05, 0.22, 0.5), vec3(0.65, 0.92, 1.0), smoothstep(0.45, 0.9, smoke) * inside) * lit;
        float bright = max(colour.r, max(colour.g, colour.b));
        // The blend multiplies by the alpha again: the colour goes out at full strength.
        gl_FragColor = vec4(colour / max(bright, 0.001), min(1.0, bright));
      }`,
  });
}
