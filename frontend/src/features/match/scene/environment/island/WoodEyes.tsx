"use client";

import { useFrame } from "@react-three/fiber";
import { useContext, useMemo } from "react";
import { seededRandom } from "@/game/domain/core/random";
import { uniform } from "@/features/shared/three/uniform";
import { LowDetailContext } from "../shared/detail";
import type { Placed } from "../shared/Instances";
import { useSpecksGeometry, useSpecksMaterial } from "../shared/specks";
import { worldNow } from "../world/now";
import type { IslandShape } from "./terrain";
import { eyeSpots } from "./woodEyes";

/** Pairs of eyes (fewer on low); they fade out as the camera comes within the first distance, full past the second. */
const PAIRS = 14;
const PAIRS_LOW = 5;
const SHY = { near: 9, far: 18 };
/** Half the gap between two eyes, in world units. */
const GAP = 0.07;

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vGlow;
  varying float vTint;
  void main() {
    // Two points per pair (seed's sign: left or right eye), spread across the screen so they always read as a pair.
    float side = sign(aSeed);
    float seed = abs(aSeed);
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 world = position + right * side * ${GAP.toFixed(2)};
    float shy = smoothstep(${SHY.near.toFixed(1)}, ${SHY.far.toFixed(1)}, distance(cameraPosition, position));
    // Each pair opens for a while and closes for a while on its own slow clock, blinking now and then while open.
    float awake = smoothstep(0.0, 0.08, sin(uTime * (0.05 + seed * 0.04) + seed * 50.0));
    float blink = step(0.06, fract(uTime * (0.21 + seed * 0.1) + seed * 9.0));
    vGlow = shy * awake * blink;
    vTint = seed;
    vec4 mv = viewMatrix * vec4(world, 1.0);
    gl_PointSize = max(2.0, 30.0 / -mv.z) * uPixelRatio;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uShow;
  varying float vGlow;
  varying float vTint;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float core = 1.0 - smoothstep(0.0, 0.5, d);
    // Mostly a cold yellow-green, a few a dull red.
    vec3 color = vTint > 0.75 ? vec3(2.4, 0.35, 0.15) : vec3(1.9, 2.1, 0.45);
    gl_FragColor = vec4(color * core, core * vGlow * uShow);
  }
`;

/** Eyes glinting in the dark among the pines at night, shrinking back as the camera nears them, in one draw. */
export function WoodEyes({ trees, shape }: { trees: readonly Placed[]; shape: IslandShape }) {
  const low = useContext(LowDetailContext);
  const geometry = useSpecksGeometry(
    useMemo(() => {
      const random = seededRandom(97);
      const positions: number[] = [];
      const seeds: number[] = [];
      for (const [x, y, z] of eyeSpots(trees, shape, low ? PAIRS_LOW : PAIRS)) {
        const seed = 0.05 + random() * 0.95;
        positions.push(x, y, z, x, y, z);
        seeds.push(-seed, seed);
      }
      return { positions, seeds };
    }, [trees, shape, low]),
  );
  const material = useSpecksMaterial(
    VERTEX,
    FRAGMENT,
    { uTime: { value: 0 }, uPixelRatio: { value: 1 }, uShow: { value: 0 } },
    "glow",
  );
  useFrame(({ clock, gl }) => {
    uniform(material, "uTime").value = clock.elapsedTime;
    uniform(material, "uPixelRatio").value = gl.getPixelRatio();
    // Only in the dark: none by day, and fewer out in the rain.
    uniform(material, "uShow").value = Math.max(0, 1 - worldNow.daylight * 1.5) * (1 - worldNow.rain * 0.5);
  });
  return <points name="olhos na mata" geometry={geometry} material={material} frustumCulled={false} />;
}
