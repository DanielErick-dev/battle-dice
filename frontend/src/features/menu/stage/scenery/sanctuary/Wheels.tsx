"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import {
  ConeGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LatheGeometry,
  PlaneGeometry,
  ShaderMaterial,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
  type Group,
  type MeshStandardMaterial,
} from "three";
import { noise } from "@/features/characters/shared/hash";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import { useRefList } from "../kit/refs";
import type { Struck } from "../kit/struck";
import { joined } from "../kit/turned";
import { gazeAt, wheelAt, WHEELS } from "./ophanim";

const TAU = Math.PI * 2;
const DEPTH = 0.05;

/** What each form's eyes look like: iris inside and out, and the white. */
export interface Gaze {
  core: string;
  iris: string;
  white: string;
}

/** Wheels within wheels, rimmed with eyes that open and look about; `broken` leaves a gap in each. */
export function Wheels({
  struck,
  metal,
  gaze,
  broken = 0,
}: {
  struck: Struck;
  metal: MeshStandardMaterial;
  gaze: Gaze;
  /** How much of each wheel is missing, 0 to 1; must be constant. */
  broken?: number;
}) {
  const parts = useMemo(
    () => ({
      bands: WHEELS.map((_, index) => band(index, broken * (0.6 + 0.5 * index))),
      eyes: WHEELS.map((_, index) => eyes(index, broken * (0.6 + 0.5 * index))),
      look: eyeMaterial(gaze),
    }),
    [broken, gaze],
  );
  useDisposables(parts);
  const [wheels, bind] = useRefList<Group>();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const since = struck();
    WHEELS.forEach((_, index) => wheels.current[index]?.rotation.set(...wheelAt(index, t, since)));
    uniform(parts.look, "uTime").value = t;
    uniform(parts.look, "uOpen").value = gazeAt(since);
  });
  return WHEELS.map((_, index) => (
    <group key={index} ref={bind(index)}>
      <mesh geometry={parts.bands[index]} material={metal} castShadow />
      <mesh geometry={parts.eyes[index]} material={parts.look} frustumCulled={false} renderOrder={1} />
    </group>
  ));
}

/** A flat band with beaded rims, standing upright and facing the house; the outermost bears rays. */
function band(index: number, missing: number): BufferGeometry {
  const { radius, width } = WHEELS[index]!;
  const arc = TAU * (1 - missing);
  const [inner, outer, half] = [radius - width / 2, radius + width / 2, DEPTH / 2];
  const section = [
    [inner, -half],
    [outer, -half],
    [outer + 0.008, 0],
    [outer, half],
    [outer - 0.018, half],
    [outer - 0.022, half - 0.012],
    [inner + 0.022, half - 0.012],
    [inner + 0.018, half],
    [inner, half],
    [inner - 0.008, 0],
    [inner, -half],
  ] as const;
  const flat = new LatheGeometry(
    section.map(([out, up]) => new Vector2(out, up)),
    160,
    Math.PI / 2,
    arc,
  ).rotateX(Math.PI / 2);
  const beads = [inner, outer].map((out) => new TorusGeometry(out, 0.009, 8, 160, arc).translate(0, 0, half));
  const rays =
    index === 0
      ? Array.from({ length: 48 }, (_, ray) => (ray / 48) * TAU)
          .filter((angle) => angle < arc)
          .map((angle, ray) => {
            const long = ray % 2 ? 0.09 : 0.2;
            return new ConeGeometry(ray % 2 ? 0.014 : 0.02, long, 4)
              .scale(1, 1, 0.5)
              .translate(0, outer + long / 2, 0)
              .rotateZ(angle - Math.PI / 2);
          })
      : [];
  return joined([flat, ...beads, ...rays]);
}

/** Its eyes, on both faces of the band, skipping what's missing. */
function eyes(index: number, missing: number): InstancedBufferGeometry {
  const { radius, width, eyes: count } = WHEELS[index]!;
  const places = Array.from({ length: count }, (_, eye) => ((eye + 0.5) / count) * TAU).filter(
    (angle) => angle < TAU * (1 - missing) - 0.05,
  );
  const plane = new PlaneGeometry(width * 1.75, width * 0.92);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute("position", plane.getAttribute("position"));
  geometry.setAttribute("uv", plane.getAttribute("uv"));
  const both = places.flatMap((angle, at) => [
    [angle, radius, 1, noise(at + index * 31)],
    [angle, radius, -1, noise(at + index * 31 + 0.5)],
  ]);
  geometry.setAttribute("place", new InstancedBufferAttribute(new Float32Array(both.flat()), 4));
  geometry.instanceCount = both.length;
  return geometry;
}

function eyeMaterial({ core, iris, white }: Gaze): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    side: DoubleSide,
    toneMapped: false,
    uniforms: { uTime: { value: 0 }, uOpen: { value: 0 } },
    vertexShader: /* glsl */ `
      // Angle round the wheel, how far out, which face (1 or -1), and a seed.
      attribute vec4 place;
      varying vec2 vAt;
      varying float vSeed;
      varying vec2 vRound;
      void main() {
        vAt = uv * 2.0 - 1.0;
        vSeed = place.w;
        vRound = vec2(cos(place.x), sin(place.x));
        // Lies along the band, on the front or the back of it.
        vec2 along = vec2(-vRound.y, vRound.x);
        vec3 at = vec3(vRound * (place.y + position.y) + along * position.x, ${(DEPTH / 2 + 0.006).toFixed(3)});
        at.z *= place.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uOpen;
      varying vec2 vAt;
      varying float vSeed;
      varying vec2 vRound;
      float hash(float n) { return fract(sin(n * 91.7) * 43758.5); }
      void main() {
        // Every eye blinks in its own time.
        float beat = uTime * (0.22 + 0.12 * vSeed) + vSeed * 7.0;
        float blink = smoothstep(0.0, 0.035, abs(fract(beat) - 0.5));
        float open = max(uOpen * blink, 0.05);
        float brow = 0.8 * (1.0 - vAt.x * vAt.x);
        float lid = brow * open;
        float seen = smoothstep(lid + 0.03, lid - 0.03, abs(vAt.y)) * step(abs(vAt.x), 0.99);
        float rim = smoothstep(brow + 0.16, brow + 0.1, abs(vAt.y));
        if (rim < 0.02) discard;
        // The gaze: held a while, then a quick look elsewhere.
        float held = floor(uTime * 0.7 + vSeed * 5.0);
        float jump = smoothstep(0.0, 0.12, fract(uTime * 0.7 + vSeed * 5.0));
        vec2 look = mix(vec2(hash(held - 1.0 + vSeed), hash(held + 6.0 + vSeed)), vec2(hash(held + vSeed), hash(held + 7.0 + vSeed)), jump) - 0.5;
        vec2 from = (vAt - look * vec2(0.55, 0.22)) * vec2(1.9, 1.0);
        float reach = length(from);
        float spokes = 0.75 + 0.25 * sin(atan(from.y, from.x) * 17.0 + vSeed * 9.0);
        vec3 white = vec3(${rgb(white)}) * (1.0 - 0.55 * pow(abs(vAt.x), 2.0)) * (1.0 - 0.4 * smoothstep(lid - 0.35, lid, vAt.y));
        vec3 iris = mix(vec3(${rgb(core)}), vec3(${rgb(iris)}), smoothstep(0.15, 0.6, reach)) * spokes;
        vec3 eye = mix(iris, white, smoothstep(0.58, 0.64, reach));
        eye *= 1.0 - 0.8 * smoothstep(0.07, 0.0, abs(reach - 0.61));
        eye = mix(vec3(0.01), eye, smoothstep(0.17, 0.23, length(from * vec2(1.8, 0.8))));
        eye += smoothstep(0.1, 0.05, length(from - vec2(-0.2, 0.25)));
        // The lids: the wheel's own metal, darker at the lash line.
        vec3 lids = vec3(${rgb(iris)}) * (0.16 + 0.2 * smoothstep(lid, brow, abs(vAt.y)));
        gl_FragColor = vec4(mix(lids, eye, seen), rim);
        #include <colorspace_fragment>
      }`,
  });
}

function rgb(hex: string): string {
  const value = parseInt(hex.slice(1), 16);
  return [16, 8, 0].map((shift) => (((value >> shift) & 255) / 255).toFixed(3)).join(", ");
}
