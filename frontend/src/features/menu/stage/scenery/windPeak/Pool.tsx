"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { Color, MeshStandardMaterial, Plane, ShaderMaterial, Vector3 } from "three";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import { Dragon } from "../kit/Dragon";
import type { Struck } from "../kit/struck";
import { FLOOR_Y } from "../../layout";
import { GROUND, POOL } from "./layout";
import { serpentAt, sinceSplash, surgeOf } from "./peak";

/** Cuts the serpent at the waterline: what is under it would come out of the cliff below. */
const ABOVE_WATER = [new Plane(new Vector3(0, 1, 0), -(FLOOR_Y + GROUND + 0.03))];

/** The spring on the summit and the serpent of water that lives in it. */
export function Pool({ struck }: { struck: Struck }) {
  const water = useMemo(() => poolMaterial(), []);
  useDisposables(water);
  useFrame(({ clock }) => {
    uniform(water, "uTime").value = clock.elapsedTime;
    uniform(water, "uSplash").value = sinceSplash(clock.elapsedTime);
    uniform(water, "uSurge").value = surgeOf("water", struck());
  });
  return (
    <>
      <mesh
        material={water}
        position={[POOL.x, GROUND + 0.035, POOL.z]}
        rotation-x={-Math.PI / 2}
        scale={POOL.radius * 1.25}
        renderOrder={2}
      >
        <circleGeometry args={[1, 64]} />
      </mesh>
      <Dragon
        length={1.5}
        curl={0.07}
        way={serpentAt}
        skin={liquid}
        onSkin={(scales) => scales.setValues({ emissiveIntensity: 0.55 + 1.6 * surgeOf("water", struck()) })}
      />
    </>
  );
}

function poolMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uSplash: { value: 99 }, uSurge: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uSplash, uSurge;
      varying vec2 vAt;
      ${GLSL_NOISE}
      float caustic(vec2 p) {
        float a = noise(p + uTime * 0.35), b = noise(p * 1.7 - uTime * 0.28 + 4.0);
        return pow(1.0 - abs(a + b - 1.0), 5.0) * noise(p * 0.8 - uTime * 0.2);
      }
      void main() {
        float reach = length(vAt);
        float shore = 0.86 + 0.12 * (noise(normalize(vAt + 0.0001) * 3.0 + 9.0) - 0.5);
        float wet = 1.0 - smoothstep(shore - 0.03, shore, reach);
        vec3 deep = mix(vec3(0.01, 0.09, 0.16), vec3(0.03, 0.3, 0.36), smoothstep(0.25, shore, reach));
        float light = caustic(vAt * 5.0);
        // Rings running out from where the serpent goes in and comes out.
        float ripple = sin((reach - uSplash * 0.55) * 34.0) * exp(-pow((reach - uSplash * 0.55) * 4.0, 2.0)) * exp(-uSplash * 0.9);
        float foam = smoothstep(0.1, 0.0, shore - reach) * (0.35 + 0.5 * noise(vAt * 14.0 + uTime * 0.6));
        vec3 color = deep + vec3(0.25, 0.62, 0.66) * (light * (0.35 + uSurge) + max(ripple, 0.0) * 0.9) + foam * vec3(0.6, 0.8, 0.82);
        gl_FragColor = vec4(color, wet * 0.95);
        #include <colorspace_fragment>
      }`,
  });
}

/** Its scales turned to running water: clear, with their light and shade kept as currents, and bright at the rim. */
function liquid(green: MeshStandardMaterial): MeshStandardMaterial {
  const water = green.clone();
  water.setValues({
    emissive: new Color("#ffffff"),
    roughness: 0.08,
    metalness: 0,
    transparent: true,
    opacity: 0.86,
    clippingPlanes: ABOVE_WATER,
  });
  water.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <map_fragment>",
        /* glsl */ `#include <map_fragment>
        float current = smoothstep(0.02, 0.5, dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2)));
        diffuseColor.rgb = mix(vec3(0.01, 0.12, 0.24), vec3(0.35, 0.85, 0.95), current);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `float brim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.5);
        totalEmissiveRadiance *= vec3(0.03, 0.22, 0.32) * current + vec3(0.25, 0.75, 0.9) * brim;`,
      );
  };
  water.customProgramCacheKey = () => "spring-serpent";
  return water;
}
