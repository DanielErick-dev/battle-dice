"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { DoubleSide, PlaneGeometry, ShaderMaterial } from "three";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";
import { SEA } from "./layout";
import { seaAt } from "./parting";

const VERTEX = /* glsl */ `
  uniform float uTime, uGap, uSwell, uSide;
  varying vec2 vAt;
  varying float vAlong, vCurl;
  ${GLSL_STEADY_NOISE}
  void main() {
    // uv.x runs from the parting (0) to the far end (1), uv.y from the floor to the crest.
    float ragged = (0.07 * steadyNoise(vec2(uv.y * 5.0 - uTime * 1.3, uSide * 4.0)) + 0.05 * uv.y * uv.y) * step(0.01, uGap);
    float round = mix(uGap + ragged, ${SEA.round.toFixed(2)}, uv.x);
    float crest = 0.1 * steadyNoise(vec2(round * 3.0 * uSide + uTime * 0.7, uTime * 0.5)) + 0.05 * steadyNoise(vec2(round * 9.0 - uTime * 1.6, 3.0));
    // Lower towards its ends, so it frames him; heaped up where it was driven back.
    float tall = ${SEA.height.toFixed(2)} * (1.0 - 0.5 * uv.x * uv.x) + uSwell + crest + (0.12 * smoothstep(0.4, 0.08, uv.x) - 0.2 * smoothstep(0.1, 0.0, uv.x)) * step(0.01, uGap);
    float up = uv.y;
    float curl = up * up * up;
    float away = ${SEA.radius.toFixed(2)} + 0.05 * sin(up * 5.0 - uTime * 1.8 + round * 4.0) - 0.2 * curl;
    vec3 at = vec3(uSide * sin(round) * away, up * tall, -cos(round) * away);
    vAt = uv;
    vAlong = round * uSide;
    vCurl = curl;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
  }
`;
/** Deep below, lit through near the crest; water sheeting down it, foam on its lip, its foot and its parted edge. */
const FRAGMENT = /* glsl */ `
  uniform float uTime, uGap;
  varying vec2 vAt;
  varying float vAlong, vCurl;
  ${GLSL_STEADY_NOISE}
  void main() {
    float sheet = steadyNoise(vec2(vAlong * 16.0, vAt.y * 2.2 + uTime * 1.5)) * 0.6 + steadyNoise(vec2(vAlong * 41.0, vAt.y * 5.0 + uTime * 2.6)) * 0.4;
    float web = steadyNoise(vec2(vAlong * 7.0 + uTime * 0.25, vAt.y * 6.0 - uTime * 0.2)) - steadyNoise(vec2(vAlong * 7.0 - uTime * 0.2 + 7.0, vAt.y * 6.0 + uTime * 0.25));
    float caustic = pow(1.0 - min(1.0, abs(web) * 2.2), 5.0);
    float torn = steadyNoise(vec2(vAlong * 24.0 + uTime * 0.6, vAt.y * 9.0 + uTime * 2.4));
    float foam = smoothstep(0.8, 1.0, vAt.y + (torn - 0.5) * 0.22);
    foam = max(foam, smoothstep(0.1, 0.0, vAt.y - torn * 0.05));
    foam = max(foam, 0.85 * smoothstep(0.05, 0.0, vAt.x - torn * 0.06) * step(0.01, uGap));
    vec3 colour = mix(vec3(0.004, 0.05, 0.09), vec3(0.02, 0.36, 0.42), smoothstep(0.0, 1.0, vAt.y));
    colour += vec3(0.1, 0.5, 0.5) * smoothstep(0.5, 0.95, sheet) * 0.5;
    colour += vec3(0.9, 0.72, 0.3) * caustic * 0.32 * (0.35 + vAt.y);
    colour = mix(colour, vec3(0.78, 0.93, 0.92), foam * (0.55 + 0.45 * torn));
    float ends = smoothstep(1.0, 0.72, vAt.x) * smoothstep(1.0, 0.95, vAt.y - 0.03 * torn);
    gl_FragColor = vec4(colour, ends * mix(0.7, 0.95, max(foam, sheet * 0.6)));
    #include <colorspace_fragment>
  }
`;

const SIDES = [-1, 1] as const;

/** The sea standing up round the back of the dais, that he parts with his arms. */
export function PartedSea({ struck }: { struck: Struck }) {
  const sea = useMemo(
    () => ({
      wall: new PlaneGeometry(1, 1, 72, 28),
      materials: SIDES.map(
        (side) =>
          new ShaderMaterial({
            uniforms: { uTime: { value: 0 }, uGap: { value: 0 }, uSwell: { value: 0 }, uSide: { value: side } },
            vertexShader: VERTEX,
            fragmentShader: FRAGMENT,
            transparent: true,
            depthWrite: false,
            side: DoubleSide,
          }),
      ),
    }),
    [],
  );
  useDisposables(sea);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const { gap, swell } = seaAt(t, struck());
    for (const material of sea.materials) {
      uniform(material, "uTime").value = t;
      uniform(material, "uGap").value = gap;
      uniform(material, "uSwell").value = swell;
    }
  });
  return sea.materials.map((material, index) => (
    <mesh key={index} geometry={sea.wall} material={material} frustumCulled={false} renderOrder={2} />
  ));
}
