"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, Color, DoubleSide, type ShaderMaterial } from "three";
import { Sparkles } from "@/features/shared/three/Sparkles";
import { uniform } from "@/features/shared/three/uniform";
import { useAge } from "@/features/shared/three/useAge";

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  uniform float uStrands;
  uniform float uTwist;
  uniform float uSpin;
  uniform float uRise;
  uniform vec3 uColor;
  uniform vec3 uCore;
  varying vec2 vUv;

  void main() {
    // A whole number of strands closes the pattern at the cylinder's seam.
    float lane = vUv.x * uStrands - vUv.y * uTwist + uTime * uSpin;
    float strand = mod(floor(lane), uStrands);
    float off = abs(fract(lane) - 0.5);

    // Each strand is a comet climbing at its own moment: a bright head and a long tail below it.
    float tail = fract(vUv.y - uTime * uRise + strand * 0.37);
    float comet = pow(tail, 2.5) * smoothstep(1.0, 0.96, tail);
    float width = mix(0.04, 0.2, tail);
    float glow = smoothstep(width, 0.0, off);
    float core = smoothstep(width * 0.35, 0.0, off);

    float ends = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
    vec3 color = uColor * glow * 1.3 + uCore * core * 1.6;
    gl_FragColor = vec4(color, comet * glow * ends * uPower);
  }
`;

interface SwirlLook {
  color: string;
  core: string;
  strands: number;
  /** Lanes a strand crosses from the feet to the top: higher coils tighter. */
  twist: number;
  /** Lanes a second. */
  spin: number;
  /** Heights a second. */
  rise: number;
  /** Radii at the top and at the feet, in the effects' units (a figure stands 1.9 tall). */
  radii: readonly [top: number, foot: number];
  height: number;
}

const LOOKS = {
  /** Fate Rune: few strands, slow and certain. */
  fate: {
    color: "#ea580c",
    core: "#fde68a",
    strands: 3,
    twist: 3,
    spin: 0.5,
    rise: 0.35,
    radii: [0.5, 0.75],
    height: 1.8,
  },
  /** Oracle's Eye: two crossing the body wide, one for each die. */
  oracle: {
    color: "#7c3aed",
    core: "#e9d5ff",
    strands: 2,
    twist: 2.5,
    spin: 0.4,
    rise: 0.4,
    radii: [0.55, 0.75],
    height: 1.8,
  },
  /** Lucky Charm: four quick ones, like the clover's leaves. */
  luck: {
    color: "#16a34a",
    core: "#fde047",
    strands: 4,
    twist: 4,
    spin: 0.8,
    rise: 0.45,
    radii: [0.5, 0.75],
    height: 1.8,
  },
  /** Wind Step: a fast, low whirl opening at the feet. */
  wind: {
    color: "#14b8a6",
    core: "#ccfbf1",
    strands: 5,
    twist: 4,
    spin: 4,
    rise: 0.9,
    radii: [0.45, 1.05],
    height: 1.3,
  },
} as const satisfies Record<string, SwirlLook>;

export type SwirlPalette = keyof typeof LOOKS;

const FADE_IN_SECONDS = 0.4;
const FADE_OUT_SECONDS = 0.6;

/** Strands of energy climbing round the body, for as long as it is mounted or for `seconds`. */
export function EnergySwirl({ palette, seconds = Infinity }: { palette: SwirlPalette; seconds?: number }) {
  const look: SwirlLook = LOOKS[palette];
  const material = useRef<ShaderMaterial>(null);
  const age = useAge();
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPower: { value: 0 },
      uStrands: { value: look.strands },
      uTwist: { value: look.twist },
      uSpin: { value: look.spin },
      uRise: { value: look.rise },
      uColor: { value: new Color(look.color) },
      uCore: { value: new Color(look.core) },
    }),
    [look],
  );

  useFrame(({ clock }) => {
    if (!material.current) return;
    const t = age(clock.elapsedTime);
    uniform(material.current, "uTime").value = t;
    uniform(material.current, "uPower").value = swirlPower(t, seconds);
  });

  return (
    <group>
      <mesh position-y={look.height / 2} renderOrder={2}>
        <cylinderGeometry args={[look.radii[0], look.radii[1], look.height, 48, 1, true]} />
        <shaderMaterial
          ref={material}
          vertexShader={VERTEX}
          fragmentShader={FRAGMENT}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          side={DoubleSide}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      {seconds === Infinity && (
        <Sparkles
          count={14}
          scale={[1.2, look.height, 1.2]}
          position-y={look.height / 2}
          size={3}
          speed={1.2}
          color={look.core}
        />
      )}
    </group>
  );
}

/** 0 to 1: flares up, holds, and is gone by `seconds`. */
export function swirlPower(age: number, seconds: number): number {
  const up = Math.min(1, age / FADE_IN_SECONDS);
  const down = Math.min(1, Math.max(0, (seconds - age) / FADE_OUT_SECONDS));
  return up * down;
}
