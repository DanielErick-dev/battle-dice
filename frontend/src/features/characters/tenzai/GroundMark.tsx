"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { ShaderMaterial, type Mesh } from "three";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useAge } from "@/features/shared/three/useAge";
import { useDisposable } from "../shared/disposal";
import { clamp01, easeOut } from "./palette";

export type GroundMarkKind = "cracks" | "ripples" | "whorl" | "scorch";

/** What a bending does to the ground under it: splits it, sends rings over it, sweeps it in a spiral, or sets it alight. */
export function GroundMark({
  kind,
  size,
  seconds,
  delay = 0,
}: {
  kind: GroundMarkKind;
  size: number;
  seconds: number;
  delay?: number;
}) {
  const mesh = useRef<Mesh>(null);
  const material = useDisposable(useMemo(() => markMaterial(kind), [kind]));
  const age = useAge();
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = age(clock.elapsedTime) - delay;
    mesh.current.visible = t >= 0 && t < seconds;
    uniform(material, "uTime").value = t;
    uniform(material, "uSpread").value = easeOut(clamp01(t / (kind === "cracks" ? 0.5 : seconds)));
    uniform(material, "uBright").value = 1 - clamp01((t - seconds * 0.55) / (seconds * 0.45));
  });
  return (
    <mesh ref={mesh} material={material} rotation-x={-Math.PI / 2} position-y={0.05} renderOrder={2}>
      <planeGeometry args={[size, size]} />
    </mesh>
  );
}

const BODIES: Readonly<Record<GroundMarkKind, string>> = {
  // Edges between the cells of a scatter of points, running further out as it spreads.
  cracks: /* glsl */ `
    vec2 p = vAt * 4.2, cell = floor(p);
    float first = 9.0, second = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 there = cell + vec2(float(x), float(y));
      vec2 at = there + vec2(steadyHash(there), steadyHash(there + 31.7));
      float off = length(at - p);
      if (off < first) { second = first; first = off; } else second = min(second, off);
    }
    float torn = steadyNoise(way * 4.0 + 7.0);
    float open = 1.0 - smoothstep(uSpread * (0.45 + torn * 0.55) - 0.1, uSpread * (0.45 + torn * 0.55), reach);
    float split = 1.0 - smoothstep(0.02, 0.09, second - first);
    alpha = split * open * 0.9;
    color = mix(vec3(0.05, 0.035, 0.025), vec3(0.75, 0.32, 0.08), (1.0 - smoothstep(0.0, 0.025, second - first)) * (1.0 - reach) * 0.6);`,
  ripples: /* glsl */ `
    float front = uSpread * 0.92;
    float torn = steadyNoise(way * 6.0 + uTime) * 0.08;
    float rings = pow(0.5 + 0.5 * sin((reach + torn - uSpread) * 34.0), 5.0) * smoothstep(front - 0.55, front, reach);
    float crest = exp(-pow((reach + torn - front) * 16.0, 2.0));
    alpha = (rings * 0.4 + crest * 0.85) * step(reach, 1.0);
    color = mix(vec3(0.2, 0.55, 0.7), vec3(0.85, 0.95, 1.0), crest);`,
  scorch: /* glsl */ `
    float lick = steadyNoise(way * 5.0 - reach * 3.0 + uTime * 2.5) * 0.6 + steadyNoise(vAt * 14.0 - uTime * 3.0) * 0.4;
    float front = exp(-pow((reach - uSpread * 0.8 + (lick - 0.5) * 0.35) * 7.0, 2.0));
    float embers = smoothstep(0.55, 0.8, lick) * (1.0 - smoothstep(0.0, uSpread * 0.85, reach));
    alpha = max(front, embers * 0.8) * (1.0 - smoothstep(0.85, 1.0, reach));
    color = mix(vec3(0.9, 0.16, 0.0), vec3(1.0, 0.72, 0.25), front * lick * 1.6) * 1.4;`,
  whorl: /* glsl */ `
    float turn = atan(vAt.y, vAt.x);
    float arms = pow(0.5 + 0.5 * sin(turn * 3.0 + reach * 11.0 - uTime * 9.0 + steadyNoise(vAt * 5.0) * 2.0), 4.0);
    alpha = arms * smoothstep(0.08, 0.3, reach) * (1.0 - smoothstep(uSpread * 0.7, uSpread, reach)) * 0.55;
    color = vec3(0.8, 1.0, 0.92);`,
};

function markMaterial(kind: GroundMarkKind): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uSpread: { value: 0 }, uBright: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uSpread, uBright;
      varying vec2 vAt;
      ${GLSL_STEADY_NOISE}
      void main() {
        float reach = length(vAt);
        vec2 way = vAt / max(reach, 0.001);
        float alpha;
        vec3 color;
        ${BODIES[kind]}
        gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0) * uBright);
      }`,
  });
}
