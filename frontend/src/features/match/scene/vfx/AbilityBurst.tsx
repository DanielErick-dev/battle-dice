"use client";

import { Sparkles } from "@/features/shared/three/Sparkles";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AdditiveBlending, Color, ShaderMaterial, type Group, type Mesh, type MeshBasicMaterial } from "three";
import { beamTexture } from "@/features/characters/shared/beamTexture";
import { useCanvasTexture } from "@/features/characters/shared/canvas";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useTriggerAge } from "@/features/shared/three/useAge";

const BURST_SECONDS = 1.3;
const COLUMN_HEIGHT = 2.6;
/** Low enough that the gesture it goes off on still shows through. */
const COLUMN_OPACITY = 0.3;

/** Inside the token's effect scale; stays mounted (pooled) and replays `delay` seconds after each new `trigger`. */
export function AbilityBurst({ color, trigger, delay = 0 }: { color: string; trigger: unknown; delay?: number }) {
  const root = useRef<Group>(null);
  const wave = useRef<Mesh>(null);
  const ripple = useMemo(() => rippleMaterial(), []);
  useEffect(() => () => ripple.dispose(), [ripple]);
  const column = useRef<Mesh>(null);
  const columnMaterial = useRef<MeshBasicMaterial>(null);
  const age = useTriggerAge(trigger, delay);
  // Past 1.0 so it glows through the bloom pass.
  const glow = useMemo(() => new Color(color).multiplyScalar(2.4), [color]);
  const rays = useCanvasTexture(columnRays);

  useFrame(({ clock }) => {
    const t = age(clock.elapsedTime) / BURST_SECONDS;
    const playing = t >= 0 && t < 1;
    if (root.current && root.current.visible !== playing) root.current.visible = playing;
    if (!playing) return;

    const spread = 1 - (1 - t) ** 3;
    wave.current?.scale.setScalar(0.4 + spread * 2.5);
    uniform(ripple, "uBright").value = (1 - t) ** 1.4;
    uniform(ripple, "uTime").value = clock.elapsedTime;
    uniform(ripple, "uColor").value = glow;

    const rise = Math.min(1, t * 4);
    column.current?.scale.set(1 - t * 0.6, rise, 1 - t * 0.6);
    // It shoots up off the ground, foot planted.
    column.current?.position.setY((COLUMN_HEIGHT / 2) * rise);
    if (columnMaterial.current) columnMaterial.current.opacity = COLUMN_OPACITY * (1 - t) ** 1.5;
  });

  return (
    <group ref={root} visible={false}>
      <mesh ref={wave} rotation-x={-Math.PI / 2} position-y={0.05} material={ripple}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      <mesh ref={column} position-y={COLUMN_HEIGHT / 2}>
        <cylinderGeometry args={[0.55, 0.75, COLUMN_HEIGHT, 32, 1, true]} />
        <meshBasicMaterial
          ref={columnMaterial}
          map={rays}
          color={glow}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <Sparkles
        count={36}
        scale={[1.6, COLUMN_HEIGHT, 1.6]}
        position-y={COLUMN_HEIGHT / 2}
        size={6}
        speed={3}
        color={color}
      />
    </group>
  );
}

const columnRays = () =>
  beamTexture({
    midStop: 0.35,
    midAlpha: 0.4,
    streakEvery: 6,
    streakWidth: (x) => 2 + (x % 3),
    streakAlpha: 0.25,
    streakAlphaStep: 0.14,
  });

/** A shockwave along the ground: a bright broken front, rays torn off it, and a glow dying behind. */
function rippleMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
    uniforms: { uTime: { value: 0 }, uBright: { value: 0 }, uColor: { value: new Color() } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uBright;
      uniform vec3 uColor;
      varying vec2 vAt;
      ${GLSL_STEADY_NOISE}
      void main() {
        float reach = length(vAt);
        vec2 way = vAt / max(reach, 0.001);
        float torn = steadyNoise(way * 5.0 + reach * 2.0 - uTime) * 0.6 + steadyNoise(way * 13.0) * 0.4;
        float off = reach - 0.84 - (torn - 0.5) * 0.09;
        float front = exp(-pow(off * (off > 0.0 ? 30.0 : 13.0), 2.0)) * (0.45 + torn);
        float rays = smoothstep(0.5, 0.95, steadyNoise(way * 17.0)) * smoothstep(0.25, 0.8, reach) * step(reach, 0.84) * 0.3;
        float glow = smoothstep(0.0, 0.8, reach) * step(off, 0.0) * 0.12;
        gl_FragColor = vec4(uColor * (front + rays + glow), uBright);
      }`,
  });
}
