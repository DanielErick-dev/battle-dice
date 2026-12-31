"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { BufferAttribute, BufferGeometry, ShaderMaterial } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import { GLOW } from "./materials";

const TOP = 2.5;

/** Out to where the snow falls. */
const REACH = 1.5;

/** Snow over a stage: `flash` lights it all up (0 to 1), `wind` drives it across, in units a second. */
export function Snowfall({ count, flash, wind = 0 }: { count: number; flash: () => number; wind?: number }) {
  const snow = useMemo(
    () => ({
      flakes: scattered(count),
      material: new ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uFlash: { value: 0 }, uWind: { value: wind } },
        vertexShader: /* glsl */ `
          uniform float uTime, uFlash, uWind;
          attribute float phase;
          varying float vLight;
          void main() {
            float drop = mod(position.y - uTime * (0.09 + 0.07 * fract(phase * 7.3)), ${TOP.toFixed(1)});
            float across = uWind == 0.0 ? position.x : mod(position.x + uTime * uWind * (0.7 + 0.6 * fract(phase * 5.7)) + ${REACH.toFixed(1)}, 2.0 * ${REACH.toFixed(1)}) - ${REACH.toFixed(1)};
            float ends = uWind == 0.0 ? 1.0 : smoothstep(${REACH.toFixed(1)}, ${REACH.toFixed(1)} * 0.7, abs(across));
            vec3 at = vec3(across + 0.09 * sin(uTime * 0.7 + phase), drop, position.z + 0.09 * cos(uTime * 0.55 + phase * 1.7));
            float glitter = pow(max(0.0, sin(uTime * 2.4 + phase * 3.0)), 12.0);
            vLight = min(1.0, min(drop * 5.0, (${TOP.toFixed(1)} - drop) * 3.0)) * ends * (0.45 + 0.6 * glitter + 1.4 * uFlash);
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
    [count, wind],
  );
  useDisposables(snow);
  useFrame(({ clock }) => {
    uniform(snow.material, "uTime").value = clock.elapsedTime;
    uniform(snow.material, "uFlash").value = flash();
  });
  return <points geometry={snow.flakes} material={snow.material} frustumCulled={false} />;
}

function scattered(count: number): BufferGeometry {
  const random = seededRandom(90);
  const [places, phases] = [new Float32Array(count * 3), new Float32Array(count)];
  for (let index = 0; index < count; index++) {
    const [angle, out] = [random() * Math.PI * 2, 0.35 + Math.sqrt(random()) * (REACH - 0.35)];
    places.set([Math.cos(angle) * out, random() * TOP, Math.sin(angle) * out], index * 3);
    phases[index] = random() * Math.PI * 2;
  }
  const flakes = new BufferGeometry();
  flakes.setAttribute("position", new BufferAttribute(places, 3));
  flakes.setAttribute("phase", new BufferAttribute(phases, 1));
  return flakes;
}
