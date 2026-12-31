import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { ShaderMaterial, type Texture } from "three";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "./struck";

const VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

/**
 * What's set in a dais's top (see MirrorDais), drawn where `mask` is white. `light` is the body of
 * `vec3 light(float reach, float turn, float gold)`: reach 0 to 1 out from the middle, turn in radians; it may read uTime and uStruck.
 */
export function useInlay(mask: Texture, light: string, struck: Struck): ShaderMaterial {
  const inlay = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uMask: { value: mask }, uTime: { value: 0 }, uStruck: { value: 99 } },
        vertexShader: VERTEX,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMask;
          uniform float uTime, uStruck;
          varying vec2 vAt;
          ${GLSL_NOISE}
          /** A ring of light running out from the middle at the beat. */
          float ring(float reach) { return exp(-pow((reach - uStruck * 1.1) * 6.0, 2.0)) * exp(-uStruck * 0.9); }
          vec3 light(float reach, float turn, float gold) { ${light} }
          void main() {
            float gold = texture2D(uMask, vAt).r;
            vec2 from = vAt - 0.5;
            gl_FragColor = vec4(light(length(from) * 2.0, atan(from.y, from.x), gold), gold);
            #include <colorspace_fragment>
          }
        `,
        transparent: true,
        depthWrite: false,
      }),
    [mask, light],
  );
  useDisposables(inlay);
  useFrame(({ clock }) => {
    uniform(inlay, "uTime").value = clock.elapsedTime;
    uniform(inlay, "uStruck").value = struck() ?? 99;
  });
  return inlay;
}
