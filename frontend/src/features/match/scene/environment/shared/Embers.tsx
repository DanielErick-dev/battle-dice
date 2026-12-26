"use client";

import { useFrame } from "@react-three/fiber";
import { useContext, useMemo } from "react";
import { seededRandom } from "@/game/domain/core/random";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { uniform } from "@/features/shared/three/uniform";
import { LowDetailContext } from "./detail";
import { useSpecksGeometry, useSpecksMaterial } from "./specks";
import { WIND_UNIFORMS } from "./wind";

/** Embers per fire (fewer on low), how widely they leave it, and how high they climb before burning out. */
const PER_FIRE = 9;
const PER_FIRE_LOW = 3;
const SPREAD = 0.18;
const CLIMB = { least: 1.3, more: 1.3 };

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec2 uWindDir;
  attribute float aSeed;
  varying float vLife;
  varying float vSeed;
  void main() {
    // Each ember loops on its own clock: born at the fire, climbing, carried downwind and wobbling as it cools.
    float life = fract(uTime * (0.22 + fract(aSeed * 7.31) * 0.25) + aSeed * 13.0);
    float climb = life * (${CLIMB.least.toFixed(2)} + fract(aSeed * 3.17) * ${CLIMB.more.toFixed(2)});
    vec3 p = position;
    p.y += climb;
    p.xz += uWindDir * climb * 0.4 + vec2(sin(uTime * 3.1 + aSeed * 40.0), cos(uTime * 2.3 + aSeed * 17.0)) * 0.12 * life;
    vLife = life;
    vSeed = aSeed;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_PointSize = max(1.5, 22.0 * (0.6 + fract(aSeed * 5.7) * 0.6) / -mv.z) * uPixelRatio;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying float vLife;
  varying float vSeed;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float core = 1.0 - smoothstep(0.0, 0.5, d);
    // White-orange as it leaves the fire, deep red as it cools; it flickers and dies out on the way up.
    vec3 hot = mix(vec3(3.2, 1.5, 0.45), vec3(1.1, 0.18, 0.04), vLife);
    float flicker = 0.6 + 0.4 * sin(uTime * 14.0 + vSeed * 60.0);
    float alive = smoothstep(0.0, 0.06, vLife) * pow(max(1.0 - vLife, 0.0), 1.4);
    gl_FragColor = vec4(hot * core * core, core * alive * flicker);
  }
`;

/** Embers rising from every fire, torch and candle given, drifting with the shared wind, in a single draw. */
export function Embers({ fires }: { fires: readonly Vec3[] }) {
  const low = useContext(LowDetailContext);
  const geometry = useSpecksGeometry(
    useMemo(() => {
      const random = seededRandom(271);
      const positions: number[] = [];
      const seeds: number[] = [];
      for (const [x, y, z] of fires) {
        for (let index = 0; index < (low ? PER_FIRE_LOW : PER_FIRE); index++) {
          positions.push(x + (random() - 0.5) * SPREAD * 2, y, z + (random() - 0.5) * SPREAD * 2);
          seeds.push(random());
        }
      }
      return { positions, seeds };
    }, [fires, low]),
  );
  const material = useSpecksMaterial(
    VERTEX,
    FRAGMENT,
    { uTime: { value: 0 }, uPixelRatio: { value: 1 }, uWindDir: WIND_UNIFORMS.uWindDir },
    "glow",
  );
  useFrame(({ clock, gl }) => {
    uniform(material, "uTime").value = clock.elapsedTime;
    uniform(material, "uPixelRatio").value = gl.getPixelRatio();
  });
  if (fires.length === 0) return null;
  return <points name="brasas" geometry={geometry} material={material} frustumCulled={false} />;
}
