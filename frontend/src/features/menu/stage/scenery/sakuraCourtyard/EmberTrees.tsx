"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import type { MeshStandardMaterial } from "three";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";
import { useDisposables } from "@/features/characters/shared/disposal";
import { usePropMesh } from "../kit/matchAssets";
import type { Struck } from "../kit/struck";
import { climbedAt } from "./blaze";
import { TREES } from "./layout";

/** His cherry trees: at the snap the fire runs up their veins and through the blossom, which smoulders on. */
export function EmberTrees({ struck }: { struck: Struck }) {
  const tree = usePropMesh("akaneTree");
  const { material, burn } = useMemo(() => burning(tree.material), [tree.material]);
  useDisposables(material);
  useFrame(({ clock }) => burn(clock.elapsedTime, climbedAt(struck())));
  return TREES.map(({ x, z, height, turn }, index) => (
    <mesh
      key={index}
      geometry={tree.geometry}
      material={material}
      position={[x, height / 2 - 0.12, z]}
      rotation-y={turn}
      scale={height / 2}
      castShadow
    />
  ));
}

/** The tree's own material, its trunk charred bark over magma; `burn` sets the time and how far the fire has climbed. */
function burning(source: MeshStandardMaterial) {
  const material = source.clone();
  const [time, climbed] = [{ value: 0 }, { value: -1 }];
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uBurnTime: time, uClimbed: climbed });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uBurnTime;\nvarying vec3 vGrown;")
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `#include <begin_vertex>
        vGrown = position;
        // The crown stirs in the heat, its tips the most; the trunk stands.
        float loose = smoothstep(-0.1, 0.9, position.y) * length(position.xz);
        transformed.x += loose * 0.035 * sin(uBurnTime * 1.1 + position.y * 3.0 + position.z * 4.0);
        transformed.y += loose * 0.025 * sin(uBurnTime * 1.7 + position.x * 7.0);
        transformed.z += loose * 0.03 * sin(uBurnTime * 0.9 + position.x * 4.0);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        uniform float uBurnTime, uClimbed;
        varying vec3 vGrown;
        ${GLSL_STEADY_NOISE}`,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `#include <map_fragment>
        float bloom = smoothstep(0.0, 0.16, vGrown.y + 0.12 * (steadyNoise(vGrown.xz * 9.0) - 0.5));
        float grain = steadyNoise(vec2(atan(vGrown.x, vGrown.z) * 9.0, vGrown.y * 5.0));
        vec3 bark = mix(vec3(0.012, 0.008, 0.008), vec3(0.085, 0.05, 0.042), grain);
        float petals = 0.45 + 0.75 * dot(diffuseColor.rgb, vec3(0.5, 0.3, 0.2));
        diffuseColor.rgb = mix(bark, mix(diffuseColor.rgb, vec3(0.62, 0.06, 0.13) * petals, 0.6), bloom);
        // Where the fire has got to: past 0 it has caught.
        float up = vGrown.y * 0.5 + 0.5;
        float ragged = steadyNoise(vGrown.xy * 7.0 + 3.0) * 0.22 + steadyNoise(vGrown.zy * 17.0) * 0.1;
        float caught = uClimbed * 1.35 - up - ragged;
        float charred = smoothstep(0.0, 0.3, caught) * bloom;
        diffuseColor.rgb *= 1.0 - 0.6 * charred;`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
        float vein = 1.0 - abs(steadyNoise(vec2(atan(vGrown.x, vGrown.z) * 2.2 + vGrown.y * 3.0, vGrown.y * 6.0)) * 2.0 - 1.0);
        vein = pow(vein, 14.0) * (1.0 - bloom);
        float running = 0.65 + 0.35 * sin(uBurnTime * 2.4 - vGrown.y * 13.0);
        totalEmissiveRadiance += vec3(1.0, 0.2, 0.02) * vein * running * (0.35 + 2.4 * smoothstep(0.0, 0.1, caught));
        // The front itself burns white-hot; behind it the blossom glows and dies, never quite out.
        float front = exp(-pow(caught * 9.0 - 0.6, 2.0));
        float flicker = steadyNoise(vGrown.xy * 11.0 + vec2(vGrown.z * 9.0, -uBurnTime * 1.6));
        float smoulder = pow(flicker, 3.0) * charred;
        totalEmissiveRadiance += bloom * (vec3(1.0, 0.15, 0.01) * front * 1.1 + vec3(1.0, 0.09, 0.005) * smoulder * 1.5);`,
      );
  };
  material.customProgramCacheKey = () => "akane-ember-tree";
  return {
    material,
    burn: (now: number, front: number) => {
      time.value = now;
      climbed.value = front;
    },
  };
}
