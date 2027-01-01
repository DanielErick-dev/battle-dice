"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  AddEquation,
  Color,
  CustomBlending,
  PlaneGeometry,
  ShaderMaterial,
  SrcColorFactor,
  ZeroFactor,
  type Group,
  type Mesh,
  type Vector3,
} from "three";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useTriggerAge } from "@/features/shared/three/useAge";
import { useDisposables } from "../shared/disposal";
import { approachLinear, ramp } from "../shared/easing";
import { jitter } from "../shared/hash";
import { Puffs } from "../shared/puffs";
import { SOUL_LIGHT } from "./graveLook";

const FALL_SECONDS = 1.6;
const WAVE_SECONDS = 3.4;
/** How far the wave of soul fire runs over the map, in world units. */
const WAVE_REACH = 58;
const MIST = 44;
/** Its puffs hang this far over the road. */
const MIST_HEIGHT = 0.8;
const MIST_LIT = new Color("#7fc4ab");
const MIST_DARK = new Color("#1c4238");

interface NightProps {
  /** Who called it, and whether it still lasts. */
  callerId: string | null;
  figures: ReadonlyMap<string, Vector3>;
  /** Tiles the mist lies along. */
  along: readonly Vec3[];
}

/** The Night of the Dead: a wave of soul fire runs over the map, and behind it the light dies and the grave mist rises. */
export function NightOfTheDead({ callerId, figures, along }: NightProps) {
  const root = useRef<Group>(null);
  const wave = useRef<Mesh>(null);
  const dark = useRef(0);
  const age = useTriggerAge(callerId);
  const made = useMemo(() => ({ screen: new PlaneGeometry(2, 2), veil: veilMaterial(), ring: waveMaterial() }), []);
  useDisposables(made);
  const mist = useMemo(() => new Puffs(MIST, MIST_LIT, MIST_DARK, MIST_HEIGHT), []);
  useEffect(() => () => mist.dispose(), [mist]);

  useFrame(({ clock: { elapsedTime: now } }, delta) => {
    dark.current = approachLinear(dark.current, callerId === null ? 0 : 1, 1 / FALL_SECONDS, delta);
    const night = dark.current;
    if (root.current) root.current.visible = night > 0;
    if (night <= 0) return;
    uniform(made.veil, "uNight").value = night;
    uniform(made.veil, "uTime").value = now;
    const t = age(now);
    const at = callerId === null ? undefined : figures.get(callerId);
    if (wave.current) {
      wave.current.visible = t < WAVE_SECONDS && at !== undefined;
      if (at) wave.current.position.set(at.x, at.y + 0.35, at.z);
    }
    uniform(made.ring, "uRun").value = ramp(t, 0.4, WAVE_SECONDS - 0.4) ** 1.25;
    uniform(made.ring, "uTime").value = now;
    for (let index = 0; index < MIST; index++) {
      const spot = along[Math.floor(jitter(index, 1) * along.length)];
      if (!spot) continue;
      const drift = now * 0.12 + index * 1.7;
      mist.set(
        index,
        spot[0] + (jitter(index, 2) - 0.5) * 5 + Math.sin(drift) * 1.4,
        spot[1] + MIST_HEIGHT,
        spot[2] + (jitter(index, 4) - 0.5) * 5 + Math.cos(drift * 0.8) * 1.4,
        4 + jitter(index, 5) * 3,
        night * (0.3 + 0.1 * Math.sin(now * 0.5 + index)),
      );
    }
    mist.commit(now);
  });

  return (
    <group ref={root} visible={false}>
      {/* Right after the solid world and before anything that glows: lights and eyes burn through the dark. */}
      <mesh geometry={made.screen} material={made.veil} frustumCulled={false} renderOrder={-20} />
      <mesh ref={wave} material={made.ring} rotation-x={-Math.PI / 2} renderOrder={2} frustumCulled={false}>
        <planeGeometry args={[WAVE_REACH * 2, WAVE_REACH * 2]} />
      </mesh>
      <primitive object={mist.mesh} />
    </group>
  );
}

/** Multiplies what's already drawn: drowned in grave green, darkest at the edges of the screen. */
function veilMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: ZeroFactor,
    blendDst: SrcColorFactor,
    uniforms: { uNight: { value: 0 }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = position.xy;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight, uTime;
      varying vec2 vAt;
      void main() {
        float edge = smoothstep(0.35, 1.5, length(vAt));
        vec3 gloom = mix(vec3(0.42, 0.66, 0.58), vec3(0.1, 0.2, 0.19), edge);
        gl_FragColor = vec4(mix(vec3(1.0), gloom * (0.96 + 0.04 * sin(uTime * 1.3)), uNight), 1.0);
      }`,
  });
}

function waveMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
    uniforms: { uRun: { value: 0 }, uTime: { value: 0 }, uColor: { value: SOUL_LIGHT } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = (uv - 0.5) * 2.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uRun, uTime;
      uniform vec3 uColor;
      varying vec2 vAt;
      ${GLSL_NOISE}
      void main() {
        float away = length(vAt);
        float torn = noise(vAt * 26.0 + uTime * 1.4) * 0.05 + noise(vAt * 60.0 - uTime) * 0.02;
        float front = away - uRun + torn;
        float crest = smoothstep(0.022, 0.0, abs(front));
        float trail = smoothstep(-0.28, 0.0, front) * step(front, 0.0) * (0.25 + 0.4 * noise(vAt * 40.0 + uTime));
        float lit = (crest * 1.6 + trail * 0.9) * (1.0 - uRun * uRun) * smoothstep(0.0, 0.02, uRun);
        gl_FragColor = vec4(mix(uColor, vec3(0.9, 1.0, 0.95), crest * 0.5) * lit, lit);
      }`,
  });
}
