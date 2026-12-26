"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  ShaderMaterial,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from "three";
import { seededRandom } from "@/game/domain/core/random";
import { useDisposables } from "@/features/characters/shared/disposal";
import { smoothstep } from "@/features/characters/shared/easing";
import { AdditiveMaterial } from "@/features/characters/shared/additive";
import { useSoftDisc } from "@/features/characters/shared/softDisc";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useAge } from "@/features/shared/three/useAge";

/** The opening's half width and half height, and how far past it the sheet it's drawn on reaches. */
const HALF: readonly [number, number] = [1.25, 1.85];
const SHEET = 1.5;
const CENTRE_Y = 1.72;
const OPEN_SECONDS = 0.6;
const CLOSE_SECONDS = 0.35;
const SPARKS = 220;
/** A figure going through throws ripples out for this long. */
const RIPPLE_SECONDS = 0.9;

const VERTEX = /* glsl */ `
varying vec2 vAt;
varying vec3 vRay;
void main() {
  vAt = uv * 2.0 - 1.0;
  vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  vRay = position - eye;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/** A torn hole onto somewhere else: far clouds and stars that slide with the eye, inside a ragged burning rim. */
const FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uOpen;
uniform float uRipple;
uniform vec3 uTint;
varying vec2 vAt;
varying vec3 vRay;
${GLSL_NOISE}
float fbm(vec2 p) {
  float sum = 0.0;
  float gain = 0.5;
  for (int octave = 0; octave < 4; octave++) {
    sum += gain * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    gain *= 0.5;
  }
  return sum;
}
void main() {
  vec2 p = vAt * ${SHEET.toFixed(2)};
  float r = length(p);
  vec2 way = p / max(r, 0.001);
  // The rim whirls round and tears at the air.
  float turn = uTime * 1.6;
  vec2 spun = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * way;
  float torn = (fbm(spun * 2.2 + r * 1.5) - 0.5) * 0.24 + (fbm(spun * 6.0 - uTime * 0.7) - 0.5) * 0.09;
  float edge = uOpen * (1.0 + torn);
  float inside = edge - r;

  float ripple = uRipple > 0.0 ? sin((r - uRipple * 1.6) * 22.0) * exp(-abs(r - uRipple * 1.6) * 5.0) * (1.0 - uRipple) : 0.0;

  // What lies beyond, deeper layer by layer.
  vec3 ray = normalize(vRay);
  vec2 slant = ray.xy / max(abs(ray.z), 0.25);
  vec3 beyond = vec3(0.008, 0.006, 0.03);
  for (int layer = 1; layer <= 3; layer++) {
    float deep = float(layer);
    vec2 q = p * vec2(${HALF[0].toFixed(2)}, ${HALF[1].toFixed(2)}) + slant * deep * 0.9 + way * ripple * 0.3;
    float swirl = 0.9 / (0.4 + length(q)) + uTime * 0.12;
    q = mat2(cos(swirl), -sin(swirl), sin(swirl), cos(swirl)) * q;
    float cloud = fbm(q * (0.7 + deep * 0.35) + deep * 7.0);
    float lit = smoothstep(0.42, 0.85, cloud + 0.25 * fbm(q * 3.0 + deep));
    beyond += mix(vec3(0.16, 0.05, 0.62), vec3(0.05, 0.38, 0.85), 0.5 + 0.5 * sin(deep * 2.6 + cloud * 7.0)) * lit * (1.1 / deep);
    vec2 cell = q * (5.0 + deep * 3.0);
    float star = hash(floor(cell) + deep * 31.0);
    vec2 off = fract(cell) - 0.5 - (vec2(hash(floor(cell) + 3.0), hash(floor(cell) + 9.0)) - 0.5) * 0.6;
    beyond += vec3(0.8, 0.9, 1.3) * step(0.93, star) * smoothstep(0.12, 0.0, length(off)) * (1.4 + sin(uTime * 3.0 + star * 90.0));
  }
  beyond += vec3(0.35, 0.55, 1.4) * max(0.0, ripple) * 1.6;
  // Darker just inside the lip, as a thing with thickness is.
  beyond *= 0.35 + 0.65 * smoothstep(0.02, 0.34, inside);

  float threads = fbm(vec2(atan(spun.y, spun.x) * 3.0, r * 9.0 - uTime * 2.2));
  float rim = exp(-abs(inside) * 34.0) + 0.55 * exp(-abs(inside + 0.035) * 13.0) * smoothstep(0.35, 0.75, threads);
  float halo = exp(-max(0.0, -inside) * 7.0) * step(inside, 0.0) * 0.3;
  vec3 fire = mix(vec3(0.45, 0.2, 1.6), vec3(1.7, 1.25, 2.4), clamp(rim, 0.0, 1.0)) * rim * 1.9 + vec3(0.25, 0.12, 0.95) * halo;

  float body = smoothstep(0.0, 0.02, inside);
  float alpha = max(body, clamp(rim * 1.2 + halo, 0.0, 1.0)) * smoothstep(${SHEET.toFixed(2)}, ${(SHEET - 0.2).toFixed(2)}, r) * step(0.01, uOpen);
  vec3 seen = beyond * body + fire;
  // Dyed another colour by how bright it is, its own violet kept when the tint is black.
  float bright = dot(seen, vec3(0.45, 0.3, 0.45));
  seen = mix(seen, bright * uTint, step(0.001, uTint.r + uTint.g + uTint.b));
  gl_FragColor = vec4(seen, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const SPARK_VERTEX = /* glsl */ `
attribute vec4 seed;
uniform float uTime;
uniform float uOpen;
uniform float uPixels;
varying float vHeat;
void main() {
  // Thrown off the rim the way it spins, falling as it dies.
  float life = fract(uTime * (0.7 + seed.y * 0.9) + seed.x);
  float from = seed.z * 6.2831853 - uTime * 1.6;
  vec2 rim = vec2(cos(from), sin(from));
  vec2 along = vec2(rim.y, -rim.x);
  vec2 at = rim * vec2(${HALF[0].toFixed(2)}, ${HALF[1].toFixed(2)}) * uOpen + (along * (0.5 + seed.w) + rim * 0.55 * seed.y) * life * 0.9;
  vec4 view = modelViewMatrix * vec4(at.x, at.y - life * life * 0.7, (seed.w - 0.5) * life * 0.9, 1.0);
  vHeat = (1.0 - life) * step(0.05, uOpen);
  gl_PointSize = uPixels * (0.018 + 0.035 * seed.y * seed.y) * (1.0 - 0.6 * life) / -view.z;
  gl_Position = projectionMatrix * view;
}
`;

const SPARK_FRAGMENT = /* glsl */ `
uniform vec3 uTint;
varying float vHeat;
void main() {
  float d = length(gl_PointCoord - 0.5);
  vec3 spark = mix(vec3(0.5, 0.25, 1.8), vec3(2.0, 1.7, 2.6), vHeat);
  spark = mix(spark, uTint * (0.6 + vHeat), step(0.001, uTint.r + uTint.g + uTint.b));
  gl_FragColor = vec4(spark * smoothstep(0.5, 0.0, d), vHeat);
  #include <colorspace_fragment>
}
`;

interface MysticPortalProps {
  /** Seconds after mount it takes to close again. */
  closesAt: number;
  /** Seconds after mount the figure goes through. */
  crossedAt: number;
  /** Dyes the whole portal (its own violet without). */
  tint?: string;
}

/** An upright portal facing along its own z, standing on the ground at its origin. */
export function MysticPortal({ closesAt, crossedAt, tint }: MysticPortalProps) {
  const root = useRef<Group>(null);
  const pool = useRef<Mesh>(null);
  const age = useAge();
  const disc = useSoftDisc();
  const parts = useMemo(() => {
    const random = seededRandom(7);
    const sparks = new BufferGeometry();
    sparks.setAttribute("position", new Float32BufferAttribute(new Float32Array(SPARKS * 3), 3));
    sparks.setAttribute("seed", new Float32BufferAttribute(Array.from({ length: SPARKS * 4 }, random), 4));
    const dye = tint ? new Color(tint).multiplyScalar(1.6) : new Color(0, 0, 0);
    const shared = { uTime: { value: 0 }, uOpen: { value: 0 }, uTint: { value: dye } };
    return {
      sheet: new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: { ...shared, uRipple: { value: 0 } },
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
      }),
      glitter: new ShaderMaterial({
        vertexShader: SPARK_VERTEX,
        fragmentShader: SPARK_FRAGMENT,
        uniforms: { ...shared, uPixels: { value: 1000 } },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
      sparks,
    };
  }, [tint]);
  useDisposables(parts);

  useFrame(({ clock, size, viewport }) => {
    const t = age(clock.elapsedTime);
    const node = root.current;
    if (!node) return;
    const opening = Math.min(1, t / OPEN_SECONDS);
    const closing = Math.min(1, Math.max(0, (t - closesAt) / CLOSE_SECONDS));
    // Overshoots a little as it tears open, and snaps shut.
    const open = (smoothstep(opening) + Math.sin(opening * Math.PI) * 0.12) * (1 - closing * closing);
    node.visible = open > 0.01;
    if (!node.visible) return;
    const sheet = node.children[0] as unknown as { material: ShaderMaterial };
    const glitter = node.children[1] as unknown as { material: ShaderMaterial };
    uniform(sheet.material, "uTime").value = t;
    uniform(sheet.material, "uOpen").value = open;
    const crossed = (t - crossedAt) / RIPPLE_SECONDS;
    uniform(sheet.material, "uRipple").value = crossed > 0 && crossed < 1 ? crossed : 0;
    uniform(glitter.material, "uPixels").value = size.height * viewport.dpr;
    const flash = crossed > 0 ? Math.max(0, 1 - crossed * 2) : 0;
    if (pool.current) {
      (pool.current.material as MeshBasicMaterial).opacity = open * (0.4 + Math.sin(t * 23) * 0.04 + flash * 0.6);
    }
  });

  return (
    <group ref={root} position-y={CENTRE_Y} visible={false}>
      <mesh material={parts.sheet} renderOrder={2}>
        <planeGeometry args={[HALF[0] * SHEET * 2, HALF[1] * SHEET * 2]} />
      </mesh>
      <points geometry={parts.sparks} material={parts.glitter} frustumCulled={false} renderOrder={3} />
      {/* Its light on the ground. */}
      <mesh ref={pool} rotation-x={-Math.PI / 2} position-y={0.05 - CENTRE_Y}>
        <planeGeometry args={[4.4, 4]} />
        <AdditiveMaterial map={disc} color={tint ?? "#6a4dff"} opacity={0} />
      </mesh>
    </group>
  );
}
