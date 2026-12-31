"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { ShaderMaterial, type Mesh } from "three";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import { GLOW } from "../kit/materials";
import type { Struck } from "../kit/struck";
import { BREW_Y, CAULDRON } from "./layout";

const PLUME = { width: 0.75, height: 1.5 };

/** Green fumes coiling off the brew, boiling over as the vial goes in. */
export function Fumes({ struck }: { struck: Struck }) {
  const fumes = useMemo(() => fumeMaterial(), []);
  useDisposables(fumes);
  const plume = useRef<Mesh>(null);
  useFrame(({ clock, camera }) => {
    const since = struck();
    uniform(fumes, "uTime").value = clock.elapsedTime;
    uniform(fumes, "uBoil").value = since === null ? 0 : Math.min(1, since * 3) * Math.exp(-since * 0.45);
    if (plume.current)
      plume.current.rotation.y = Math.atan2(camera.position.x - CAULDRON.x, camera.position.z - CAULDRON.z);
  });
  return (
    <mesh ref={plume} material={fumes} position={[CAULDRON.x, BREW_Y + PLUME.height / 2, CAULDRON.z]} renderOrder={2}>
      <planeGeometry args={[PLUME.width, PLUME.height]} />
    </mesh>
  );
}

function fumeMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    ...GLOW,
    uniforms: { uTime: { value: 0 }, uBoil: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uBoil;
      varying vec2 vAt;
      ${GLSL_STEADY_NOISE}
      void main() {
        float up = vAt.y;
        float sway = (steadyNoise(vec2(up * 2.2 - uTime * 0.35, 3.0)) - 0.5) * 0.5 * up;
        float off = abs(vAt.x - 0.5 - sway) * 2.0;
        float width = mix(0.36, 0.7, up);
        float body = smoothstep(width, 0.0, off) * smoothstep(0.0, 0.06, up) * pow(1.0 - up, 1.4);
        vec2 at = vec2((vAt.x - sway) * 4.0, up * 4.5 - uTime * 0.7);
        float curl = steadyNoise(at + steadyNoise(at * 1.7) * 1.2);
        float bright = body * smoothstep(0.3, 0.8, curl) * (0.4 + 0.9 * uBoil);
        gl_FragColor = vec4(mix(vec3(0.1, 0.75, 0.35), vec3(0.7, 1.0, 0.75), bright), min(1.0, bright));
      }`,
  });
}
