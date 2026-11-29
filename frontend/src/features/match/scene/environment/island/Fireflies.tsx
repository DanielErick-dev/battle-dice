"use client";

import { useFrame } from "@react-three/fiber";
import { useContext, useMemo, useEffect } from "react";
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, ShaderMaterial } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { uniform } from "@/features/shared/three/uniform";
import { LowDetailContext } from "../shared/detail";
import type { Placed } from "../shared/Instances";
import { worldNow } from "../world/now";

/** Fireflies (fewer on low quality), how high they hover and how far they wander from home. */
const COUNT = 70;
const COUNT_LOW = 25;
const HOVER = { least: 0.4, more: 1.2 };
const WANDER = 0.9;

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vGlow;
  void main() {
    vec3 home = position;
    float t = uTime * (0.35 + fract(aSeed * 7.13) * 0.4) + aSeed * 40.0;
    vec3 wander = vec3(sin(t * 1.3), sin(t * 0.9) * 0.4, cos(t * 1.1)) * ${WANDER.toFixed(2)};
    vec4 mv = viewMatrix * vec4(home + wander, 1.0);
    // Each blinks on its own rhythm.
    vGlow = smoothstep(0.55, 1.0, sin(uTime * (1.2 + fract(aSeed * 3.7)) + aSeed * 20.0));
    gl_PointSize = 150.0 * uPixelRatio / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uShow;
  varying float vGlow;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float core = 1.0 - smoothstep(0.0, 0.5, d);
    gl_FragColor = vec4(vec3(0.8, 1.0, 0.45) * 1.6, core * core * vGlow * uShow);
  }
`;

/** A few fireflies drifting and blinking over the meadows near the trail, in one draw. */
export function Fireflies({ spots }: { spots: readonly Placed[] }) {
  const low = useContext(LowDetailContext);
  const geometry = useMemo(() => {
    const random = seededRandom(419);
    const count = Math.min(spots.length, low ? COUNT_LOW : COUNT);
    const positions: number[] = [];
    const seeds: number[] = [];
    for (let index = 0; index < count; index++) {
      const spot = spots[Math.floor(random() * spots.length)];
      if (!spot) continue;
      positions.push(spot.x, spot.y + HOVER.least + random() * HOVER.more, spot.z);
      seeds.push(random());
    }
    const result = new BufferGeometry();
    result.setAttribute("position", new Float32BufferAttribute(positions, 3));
    result.setAttribute("aSeed", new Float32BufferAttribute(seeds, 1));
    return result;
  }, [spots, low]);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 }, uShow: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ clock, gl }) => {
    uniform(material, "uTime").value = clock.elapsedTime;
    uniform(material, "uPixelRatio").value = gl.getPixelRatio();
    // Only out at night, and they shelter from the rain.
    uniform(material, "uShow").value = (1 - worldNow.daylight) * (1 - worldNow.rain * 0.85);
  });
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
