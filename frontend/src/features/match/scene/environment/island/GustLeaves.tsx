"use client";

import { useFrame } from "@react-three/fiber";
import { useContext, useMemo } from "react";
import { Color, Vector3 } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { uniform } from "@/features/shared/three/uniform";
import { LowDetailContext } from "../shared/detail";
import { useSpecksGeometry, useSpecksMaterial } from "../shared/specks";
import { TRAIL_GROUND } from "../shared/trailPlan";
import { GUST, WIND_UNIFORMS } from "../shared/wind";
import { worldNow } from "../world/now";

/** Leaves and petals (fewer on low) riding each gust across a stretch this wide round what the camera looks at. */
const COUNT = 70;
const COUNT_LOW = 22;
const STRETCH = 30;
/** How far the camera's gaze reaches ahead to centre the stretch, as in AirMotes. */
const AHEAD = 14;

const VERTEX = /* glsl */ `
  uniform float uWindTime;
  uniform vec2 uWindDir;
  uniform float uGustAt;
  uniform vec3 uCentre;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vShow;
  varying float vSpin;
  varying float vKind;
  void main() {
    // Each rides inside the gust band (position.z: where in it), spread along the band (x), tumbling up and down (y).
    vec2 side = vec2(-uWindDir.y, uWindDir.x);
    float centreAlong = dot(uCentre.xz, uWindDir);
    float along = uGustAt + position.z * ${(GUST.width * 1.2).toFixed(2)} + sin(uWindTime * 1.7 + aSeed * 23.0) * 0.5;
    float across = dot(uCentre.xz, side) + position.x * ${STRETCH.toFixed(1)} + sin(uWindTime * 0.8 + aSeed * 9.0) * 0.7;
    float hop = abs(sin(uWindTime * (1.5 + aSeed) + aSeed * 31.0));
    vec3 world = vec3(uWindDir * along + side * across, 0.0).xzy;
    world.y = ${TRAIL_GROUND.toFixed(2)} + 0.12 + position.y * 1.3 * hop;
    // Only while the gust crosses the stretch, and thinning towards its ends.
    vShow = (1.0 - smoothstep(${(STRETCH * 0.3).toFixed(1)}, ${(STRETCH * 0.5).toFixed(1)}, abs(along - centreAlong)))
      * (1.0 - smoothstep(0.38, 0.5, abs(position.x)));
    vSpin = uWindTime * (4.0 + aSeed * 5.0) + aSeed * 40.0;
    vKind = aSeed;
    vec4 mv = viewMatrix * vec4(world, 1.0);
    gl_PointSize = max(1.5, 110.0 * (0.7 + fract(aSeed * 7.7) * 0.6) / -mv.z) * uPixelRatio;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uLeaf;
  uniform vec3 uDry;
  uniform vec3 uPetal;
  uniform float uLight;
  varying float vShow;
  varying float vSpin;
  varying float vKind;
  void main() {
    // A narrow leaf turning in the air: rotated, squashed as it flips edge-on, cut out without blending.
    vec2 p = gl_PointCoord - 0.5;
    float c = cos(vSpin);
    float s = sin(vSpin * 0.7);
    p = mat2(c, -s, s, c) * p;
    p.y /= 0.3 + 0.7 * abs(sin(vSpin * 1.3));
    if (dot(p * vec2(1.0, 2.4), p * vec2(1.0, 2.4)) > 0.25) discard;
    if (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) > vShow) discard;
    vec3 color = vKind < 0.55 ? uLeaf : vKind < 0.85 ? uDry : uPetal;
    gl_FragColor = vec4(color * uLight, 1.0);
    #include <colorspace_fragment>
  }
`;

/** A few dead leaves and petals carried along by each gust of the shared wind, in a single draw. */
export function GustLeaves() {
  const low = useContext(LowDetailContext);
  const geometry = useSpecksGeometry(
    useMemo(() => {
      const random = seededRandom(509);
      const positions: number[] = [];
      const seeds: number[] = [];
      for (let index = 0; index < (low ? COUNT_LOW : COUNT); index++) {
        positions.push(random() - 0.5, random(), random() - 0.5);
        seeds.push(random());
      }
      return { positions, seeds };
    }, [low]),
  );
  const material = useSpecksMaterial(
    VERTEX,
    FRAGMENT,
    {
      uWindTime: WIND_UNIFORMS.uWindTime,
      uWindDir: WIND_UNIFORMS.uWindDir,
      uGustAt: WIND_UNIFORMS.uGustAt,
      uCentre: { value: new Vector3() },
      uPixelRatio: { value: 1 },
      uLeaf: { value: new Color("#3f4a26") },
      uDry: { value: new Color("#6b4a26") },
      uPetal: { value: new Color("#9a86b8") },
      uLight: { value: 1 },
    },
    "cutout",
  );
  useFrame(({ gl, camera }) => {
    uniform(material, "uPixelRatio").value = gl.getPixelRatio();
    const centre = uniform(material, "uCentre").value as Vector3;
    camera.getWorldDirection(centre);
    centre.multiplyScalar(AHEAD).add(camera.position);
    // Dim under the moon, never quite black; a little darker in rain.
    uniform(material, "uLight").value = (0.35 + worldNow.daylight * 0.9) * (1 - worldNow.rain * 0.3);
  });
  return <points name="folhas na rajada" geometry={geometry} material={material} frustumCulled={false} />;
}
