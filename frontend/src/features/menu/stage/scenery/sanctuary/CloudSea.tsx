"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { Color, InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry, ShaderMaterial } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";
import { DAIS } from "./layout";
import { partedAt } from "./ophanim";

/** The sea of cloud (or of smoke) his dais floats on, rolling round it and thrown back as he lands. */
export function CloudSea({
  count,
  struck,
  shade,
  light,
}: {
  count: number;
  struck: Struck;
  /** The cloud's colour in its folds, and on its crowns. */
  shade: string;
  light: string;
}) {
  const parts = useMemo(() => ({ banks: banks(count), cloud: cloudMaterial(shade, light) }), [count, shade, light]);
  useDisposables(parts);
  useFrame(({ clock }) => {
    uniform(parts.cloud, "uTime").value = clock.elapsedTime;
    uniform(parts.cloud, "uParted").value = partedAt(struck());
  });
  return <mesh geometry={parts.banks} material={parts.cloud} frustumCulled={false} renderOrder={-2} />;
}

/** Every bank's angle round the dais, how far out, how high, and its size and seed; the far ones drawn first. */
function banks(count: number): InstancedBufferGeometry {
  const random = seededRandom(21);
  const places = Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    return {
      angle,
      out: DAIS.lower + 0.22 + random() * 0.45,
      y: -0.5 + random() * 0.14 - 0.3 * Math.max(0, Math.sin(angle)),
      size: 0.75 + random() * 0.5,
      seed: random() * 40,
    };
  }).sort((a, b) => Math.sin(a.angle) * a.out - Math.sin(b.angle) * b.out);
  const plane = new PlaneGeometry(1.7, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute("position", plane.getAttribute("position"));
  geometry.setAttribute("uv", plane.getAttribute("uv"));
  geometry.setAttribute(
    "place",
    new InstancedBufferAttribute(
      new Float32Array(places.flatMap(({ angle, out, y, size }) => [angle, out, y, size])),
      4,
    ),
  );
  geometry.setAttribute("seed", new InstancedBufferAttribute(new Float32Array(places.map(({ seed }) => seed)), 1));
  geometry.instanceCount = count;
  return geometry;
}

function cloudMaterial(shade: string, light: string): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uParted: { value: 0 },
      uShade: { value: new Color(shade) },
      uLight: { value: new Color(light) },
    },
    vertexShader: /* glsl */ `
      attribute vec4 place;
      attribute float seed;
      uniform float uTime, uParted;
      varying vec2 vAt;
      varying float vSeed;
      void main() {
        vAt = uv;
        vSeed = seed;
        // Rocking to and fro, not going round: the far banks must stay drawn first.
        float angle = place.x + 0.12 * sin(uTime * 0.13 + seed);
        float out_ = place.y + uParted;
        vec3 middle = vec3(cos(angle) * out_, place.z + 0.03 * sin(uTime * 0.4 + seed), sin(angle) * out_);
        vec4 seen = modelViewMatrix * vec4(middle, 1.0);
        seen.xy += position.xy * place.w * (1.0 + 0.05 * sin(uTime * 0.3 + seed * 2.0));
        gl_Position = projectionMatrix * seen;
        // Tested as if it stood further back: upright, it would cut into the dais.
        vec4 back = projectionMatrix * (seen - vec4(0.0, 0.0, 0.7, 0.0));
        gl_Position.z = back.z / back.w * gl_Position.w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uShade, uLight;
      varying vec2 vAt;
      varying float vSeed;
      ${GLSL_NOISE}
      float heaps(vec2 p) {
        float sum = 0.0, part = 0.5;
        for (int octave = 0; octave < 5; octave++) {
          // Puffs with creases between them, turned a little each time so the lattice never shows.
          sum += part * abs(noise(p) * 2.0 - 1.0);
          p = mat2(1.6, 1.2, -1.2, 1.6) * p + vec2(uTime * 0.05, -uTime * 0.03);
          part *= 0.5;
        }
        return sum;
      }
      float thick(vec2 at) {
        vec2 from = (at - vec2(0.5, 0.45)) * vec2(2.0, 2.25);
        float round_ = 1.0 - dot(from, from);
        return round_ * 0.9 + (heaps(at * vec2(5.1, 3.0) + vSeed) - 0.42) * 1.9;
      }
      void main() {
        float here = thick(vAt);
        float cover = smoothstep(0.05, 0.5, here);
        vec2 edge = smoothstep(vec2(0.0), vec2(0.14), vAt) * smoothstep(vec2(0.0), vec2(0.14), 1.0 - vAt);
        cover *= edge.x * edge.y;
        if (cover < 0.004) discard;
        // Lit from above and the left: where it thins that way, it catches the light.
        float lit = clamp(0.3 + (here - thick(vAt + vec2(-0.02, 0.035))) * 1.3 + (vAt.y - 0.5) * 1.1, 0.0, 1.0);
        gl_FragColor = vec4(mix(uShade, uLight, lit), cover * 0.92);
        #include <colorspace_fragment>
      }`,
  });
}
