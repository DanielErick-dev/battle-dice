"use client";

import { Sparkles } from "@/features/shared/three/Sparkles";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, Color, DoubleSide, type Mesh, type MeshBasicMaterial, type ShaderMaterial } from "three";
import { uniform } from "@/features/shared/three/uniform";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { approachLinear } from "@/features/characters/shared/easing";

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
  uniform vec3 uColor;
  uniform vec3 uCore;
  varying vec2 vUv;

${GLSL_NOISE}

  // The same all the way round: over the last stretch it turns into what the first one starts from.
  float around(float x, float y, float wide) {
    float seam = smoothstep(0.75, 1.0, x);
    return mix(noise(vec2(x * wide + 40.0, y)), noise(vec2((x - 1.0) * wide + 40.0, y)), seam);
  }

  void main() {
    // Tongues of energy scrolling upwards, wrapped seamlessly around the cylinder.
    float up = vUv.y * 3.0 - uTime * 2.6;
    float flames = around(vUv.x, up, 8.0) * 0.6 + around(vUv.x, up * 2.3 + 4.0, 18.4) * 0.4;
    float shape = smoothstep(0.0, 0.12, vUv.y) * pow(max(1.0 - vUv.y, 0.0), 1.3);
    float body = smoothstep(0.35, 0.85, flames * shape * 1.8);

    vec3 color = mix(uColor, uCore, body * 0.6) * (1.1 + body * 0.9);
    gl_FragColor = vec4(color, body * uPower);
  }
`;

/** Outer flame, outer core, inner flame, inner core. */
const PALETTES = {
  gold: ["#ffb300", "#ffe08a", "#ffc21a", "#fff1b0"],
  /** Berserk Fury. */
  red: ["#ff1f1f", "#ff8a7a", "#ff3b2f", "#ffc2b8"],
} as const;

type AuraPalette = keyof typeof PALETTES;

const HEIGHT = 2.3;
/** Per second: how fast the aura flares up and dies down. */
const FADE_RATE = 5;
const SHOCKWAVE_SECONDS = 0.6;

/** Golden or Berserk Fury red, with colours above 1.0 so the bloom picks them up. */
export function EnergyAura({ active, palette = "gold" }: { active: boolean; palette?: AuraPalette }) {
  const [outerColor, outerCore, innerColor, innerCore] = PALETTES[palette];
  const outer = useRef<ShaderMaterial>(null);
  const inner = useRef<ShaderMaterial>(null);
  const wave = useRef<Mesh>(null);
  const waveMaterial = useRef<MeshBasicMaterial>(null);
  const power = useRef(0);
  const shockwaveColor = useMemo(() => new Color(innerColor).multiplyScalar(2), [innerColor]);
  const ignitedAt = useRef<number | null>(null);
  const wasActive = useRef(false);

  const outerUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPower: { value: 0 },
      uColor: { value: new Color(outerColor) },
      uCore: { value: new Color(outerCore) },
    }),
    [outerColor, outerCore],
  );
  const innerUniforms = useMemo(
    () => ({
      uTime: { value: 3.7 },
      uPower: { value: 0 },
      uColor: { value: new Color(innerColor) },
      uCore: { value: new Color(innerCore) },
    }),
    [innerColor, innerCore],
  );

  useFrame(({ clock }, delta) => {
    if (active && !wasActive.current) ignitedAt.current = clock.elapsedTime;
    wasActive.current = active;

    power.current = approachLinear(power.current, active ? 1 : 0, FADE_RATE, delta);
    if (outer.current) advanceFlame(outer.current, delta, power.current);
    if (inner.current) advanceFlame(inner.current, delta * 1.4, power.current);

    const since = ignitedAt.current === null ? Infinity : clock.elapsedTime - ignitedAt.current;
    const t = Math.min(1, since / SHOCKWAVE_SECONDS);
    if (wave.current && waveMaterial.current) {
      wave.current.visible = t < 1;
      wave.current.scale.setScalar(0.4 + t * 3);
      waveMaterial.current.opacity = (1 - t) * 0.9;
    }
  });

  return (
    <group>
      <mesh position-y={HEIGHT / 2} renderOrder={2}>
        <cylinderGeometry args={[0.6, 1.0, HEIGHT, 48, 1, true]} />
        <shaderMaterial
          ref={outer}
          vertexShader={VERTEX}
          fragmentShader={FRAGMENT}
          uniforms={outerUniforms}
          transparent
          depthWrite={false}
          side={DoubleSide}
          blending={AdditiveBlending}
        />
      </mesh>
      <mesh position-y={HEIGHT * 0.4} renderOrder={2}>
        <cylinderGeometry args={[0.42, 0.72, HEIGHT * 0.8, 32, 1, true]} />
        <shaderMaterial
          ref={inner}
          vertexShader={VERTEX}
          fragmentShader={FRAGMENT}
          uniforms={innerUniforms}
          transparent
          depthWrite={false}
          side={DoubleSide}
          blending={AdditiveBlending}
        />
      </mesh>

      <mesh ref={wave} rotation-x={-Math.PI / 2} position-y={0.05} visible={false}>
        <ringGeometry args={[0.45, 0.6, 48]} />
        <meshBasicMaterial
          ref={waveMaterial}
          color={shockwaveColor}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {active && (
        <Sparkles
          count={28}
          scale={[1.2, HEIGHT, 1.2]}
          position-y={HEIGHT / 2}
          size={4}
          speed={2.2}
          color={innerColor}
        />
      )}
    </group>
  );
}

function advanceFlame(material: ShaderMaterial, seconds: number, power: number): void {
  uniform(material, "uTime").value += seconds;
  uniform(material, "uPower").value = power;
}
