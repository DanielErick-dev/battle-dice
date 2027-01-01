"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry, ShaderMaterial } from "three";
import { noise } from "@/features/characters/shared/hash";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "./struck";

const SIZE = 0.105;

/** Butterflies that hatch one after another at the beat and flutter round the figure from then on. */
export function Butterflies({
  count,
  struck,
  hatchedAt,
  wings,
  size = SIZE,
}: {
  count: number;
  struck: Struck;
  /** How big one is, `lag` (0 to 1) telling it from the others. */
  hatchedAt: (since: number | null, lag: number) => number;
  /** GLSL that sets `color` from `shape` (0 at the wing's edge), `vAt`, `vSeed` and `uTime`. */
  wings: string;
  size?: number;
}) {
  const parts = useMemo(() => ({ swarm: swarm(count), dust: wingMaterial(wings, size) }), [count, wings, size]);
  useDisposables(parts);
  useFrame(({ clock }) => {
    uniform(parts.dust, "uTime").value = clock.elapsedTime;
    const since = struck();
    const grown = parts.swarm.getAttribute("grown") as InstancedBufferAttribute;
    for (let index = 0; index < grown.count; index++) grown.setX(index, hatchedAt(since, noise(index >> 1)));
    grown.needsUpdate = true;
  });
  return <mesh geometry={parts.swarm} material={parts.dust} frustumCulled={false} renderOrder={5} />;
}

/** Two wings a butterfly: which side each is, and the butterfly's seed. */
function swarm(count: number): InstancedBufferGeometry {
  const wing = new PlaneGeometry(1, 1.5).translate(0.5, 0, 0);
  const geometry = new InstancedBufferGeometry();
  geometry.index = wing.index;
  geometry.setAttribute("position", wing.getAttribute("position"));
  geometry.setAttribute("uv", wing.getAttribute("uv"));
  const wings = Array.from({ length: count * 2 }, (_, index) => [index % 2 ? -1 : 1, noise((index >> 1) + 400)]);
  geometry.setAttribute("wing", new InstancedBufferAttribute(new Float32Array(wings.flat()), 2));
  geometry.setAttribute("grown", new InstancedBufferAttribute(new Float32Array(count * 2), 1));
  geometry.instanceCount = count * 2;
  return geometry;
}

function wingMaterial(wings: string, size: number): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec2 wing;
      attribute float grown;
      uniform float uTime;
      varying vec2 vAt;
      varying float vSeed;
      vec3 way(float t, float seed) {
        float turn = seed * 6.2832 + t * (0.22 + 0.16 * fract(seed * 7.0)) * (fract(seed * 13.0) < 0.5 ? 1.0 : -1.0);
        float out_ = 0.72 + 0.5 * fract(seed * 29.0) + 0.1 * sin(t * 0.8 + seed * 40.0);
        float up = 0.45 + 1.7 * fract(seed * 53.0) + 0.14 * sin(t * 1.3 + seed * 60.0) + 0.05 * sin(t * 5.0 + seed * 90.0);
        vec3 at = vec3(cos(turn) * out_, up, sin(turn) * out_ * 0.8 - 0.1);
        // Crossing in front, they dip below the figure's face.
        float crossing = smoothstep(0.0, 0.3, at.z) * (1.0 - smoothstep(0.12, 0.5, abs(at.x)));
        at.y = mix(at.y, 1.05, crossing * smoothstep(1.1, 1.3, up) * (1.0 - smoothstep(2.0, 2.15, up)));
        return at;
      }
      void main() {
        vAt = uv;
        vSeed = wing.y;
        vec3 here = way(uTime, wing.y);
        vec3 ahead = normalize(way(uTime + 0.1, wing.y) - here);
        vec3 side = normalize(cross(ahead, vec3(0.0, 1.0, 0.0)));
        vec3 above = cross(side, ahead);
        // Quick beats, with now and then a glide on wings held high.
        float beat = 0.5 + 0.95 * sin(uTime * (13.0 + 5.0 * wing.y) + wing.y * 30.0) * (0.45 + 0.55 * step(0.25, fract(uTime * 0.3 + wing.y * 9.0)));
        vec3 spread = side * wing.x * cos(beat) + above * sin(beat);
        vec3 at = here + (spread * position.x + ahead * position.y) * ${size.toFixed(3)} * (0.7 + 0.6 * wing.y) * grown;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(at, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vAt;
      varying float vSeed;
      ${GLSL_NOISE}
      float lobe(vec2 at, vec2 middle, vec2 size, float tilt) {
        vec2 from = at - middle;
        from = vec2(cos(tilt) * from.x + sin(tilt) * from.y, -sin(tilt) * from.x + cos(tilt) * from.y) / size;
        return 1.0 - length(from);
      }
      void main() {
        float fore = lobe(vAt, vec2(0.44, 0.7), vec2(0.5, 0.25), 0.5);
        float hind = lobe(vAt, vec2(0.33, 0.33), vec2(0.36, 0.24), -0.6);
        float shape = max(fore, hind) + 0.12 * (noise(vAt * 9.0 + vSeed * 20.0 + uTime) - 0.5);
        if (shape < 0.02) discard;
        vec3 color;
        ${wings}
        gl_FragColor = vec4(color, 0.95);
      }`,
  });
}
