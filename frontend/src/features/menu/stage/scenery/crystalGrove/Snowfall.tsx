"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { BufferAttribute, BufferGeometry, ShaderMaterial } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposal } from "../kit/dispose";
import { GLOW } from "../kit/materials";
import type { Struck } from "../kit/struck";
import { flashAt } from "./blooming";

const TOP = 2.5;

/** Slow snow over the lake; it glitters as the ring closes. */
export function Snowfall({ count, struck }: { count: number; struck: Struck }) {
  const snow = useMemo(
    () => ({
      flakes: scattered(count),
      material: new ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uFlash: { value: 0 } },
        vertexShader: /* glsl */ `
          uniform float uTime, uFlash;
          attribute float phase;
          varying float vLight;
          void main() {
            float drop = mod(position.y - uTime * (0.09 + 0.07 * fract(phase * 7.3)), ${TOP.toFixed(1)});
            vec3 at = vec3(position.x + 0.09 * sin(uTime * 0.7 + phase), drop, position.z + 0.09 * cos(uTime * 0.55 + phase * 1.7));
            float glitter = pow(max(0.0, sin(uTime * 2.4 + phase * 3.0)), 12.0);
            vLight = min(1.0, min(drop * 5.0, (${TOP.toFixed(1)} - drop) * 3.0)) * (0.45 + 0.6 * glitter + 1.4 * uFlash);
            vec4 seen = modelViewMatrix * vec4(at, 1.0);
            gl_Position = projectionMatrix * seen;
            gl_PointSize = (9.0 + 9.0 * fract(phase * 3.1) + 8.0 * uFlash) * 2.6 / -seen.z;
          }
        `,
        fragmentShader: /* glsl */ `
          varying float vLight;
          void main() {
            float soft = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5));
            gl_FragColor = vec4(vec3(0.75, 0.93, 1.0) * vLight, soft * soft);
            #include <colorspace_fragment>
          }
        `,
        ...GLOW,
      }),
    }),
    [count],
  );
  useDisposal(snow);
  useFrame(({ clock }) => {
    uniform(snow.material, "uTime").value = clock.elapsedTime;
    uniform(snow.material, "uFlash").value = flashAt(struck());
  });
  return <points geometry={snow.flakes} material={snow.material} frustumCulled={false} />;
}

function scattered(count: number): BufferGeometry {
  const random = seededRandom(90);
  const [places, phases] = [new Float32Array(count * 3), new Float32Array(count)];
  for (let index = 0; index < count; index++) {
    const [angle, out] = [random() * Math.PI * 2, 0.35 + Math.sqrt(random()) * 1.15];
    places.set([Math.cos(angle) * out, random() * TOP, Math.sin(angle) * out], index * 3);
    phases[index] = random() * Math.PI * 2;
  }
  const flakes = new BufferGeometry();
  flakes.setAttribute("position", new BufferAttribute(places, 3));
  flakes.setAttribute("phase", new BufferAttribute(phases, 1));
  return flakes;
}
