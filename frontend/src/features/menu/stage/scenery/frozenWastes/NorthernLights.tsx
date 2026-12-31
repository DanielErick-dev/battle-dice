"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { DoubleSide, PlaneGeometry, ShaderMaterial } from "three";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import { GLOW } from "../kit/materials";
import type { Struck } from "../kit/struck";
import { auroraAt } from "./breaking";

/** Each curtain of light: how high its hem hangs, how far back, how tall, and where in the noise it is. */
const CURTAINS = [
  { y: 0.75, z: -1.5, tall: 1.5, seed: 0 },
  { y: 1.05, z: -2.0, tall: 1.6, seed: 5.3 },
] as const;

/** Northern lights over the ice, faint until his roar sets them blazing. */
export function NorthernLights({ struck }: { struck: Struck }) {
  const sky = useMemo(
    () => ({
      curtain: new PlaneGeometry(4.4, 1, 90, 1).translate(0, 0.5, 0),
      materials: CURTAINS.map(
        ({ seed }) =>
          new ShaderMaterial({
            uniforms: { uTime: { value: 0 }, uLight: { value: 0 }, uSeed: { value: seed } },
            vertexShader: /* glsl */ `
              uniform float uTime, uSeed;
              varying vec2 vUv;
              void main() {
                vUv = uv;
                vec3 at = position;
                at.z += 0.3 * sin(at.x * 2.1 + uTime * 0.35 + uSeed) + 0.12 * sin(at.x * 5.0 - uTime * 0.5);
                at.y += 0.1 * sin(at.x * 1.7 + uTime * 0.3 + uSeed);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
              }
            `,
            fragmentShader: /* glsl */ `
              uniform float uTime, uLight, uSeed;
              varying vec2 vUv;
              ${GLSL_STEADY_NOISE}
              void main() {
                float across = vUv.x * 9.0 + uSeed;
                float rays = steadyNoise(vec2(across * 6.0 + uTime * 0.5, uTime * 0.25)) * 0.6 + steadyNoise(vec2(across * 17.0 - uTime * 0.7, 4.0)) * 0.4;
                float drift = smoothstep(0.25, 0.75, steadyNoise(vec2(across * 0.6 - uTime * 0.12, uTime * 0.1)));
                // A sharp hem below, long rays thinning away above.
                float hem = smoothstep(0.0, 0.07, vUv.y);
                float high = pow(1.0 - vUv.y, 1.3 + 2.2 * (1.0 - rays));
                float sides = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
                vec3 colour = mix(vec3(0.05, 0.95, 0.55), vec3(0.25, 0.3, 1.0), smoothstep(0.1, 0.75, vUv.y));
                colour = mix(colour, vec3(0.75, 0.2, 0.9), smoothstep(0.5, 1.0, vUv.y) * 0.6);
                vec3 light = colour * hem * high * sides * (0.35 + 0.65 * drift) * (0.4 + 0.9 * rays) * uLight;
                // Its brightness goes in alpha too: the canvas is see-through, and full alpha would black out the page.
                float bright = max(light.r, max(light.g, light.b));
                gl_FragColor = vec4(light / max(bright, 0.001), min(1.0, bright));
                #include <colorspace_fragment>
              }
            `,
            ...GLOW,
            side: DoubleSide,
          }),
      ),
    }),
    [],
  );
  useDisposables(sky);
  useFrame(({ clock }) => {
    const light = auroraAt(struck());
    for (const material of sky.materials) {
      uniform(material, "uTime").value = clock.elapsedTime;
      uniform(material, "uLight").value = light;
    }
  });
  return CURTAINS.map(({ y, z, tall }, index) => (
    <mesh
      key={index}
      geometry={sky.curtain}
      material={sky.materials[index]}
      position={[0, y, z]}
      scale-y={tall}
      renderOrder={-2}
    />
  ));
}
