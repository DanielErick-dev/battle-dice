"use client";

import { useMemo } from "react";
import { MeshStandardMaterial } from "three";
import { useDisposable } from "@/features/characters/shared/disposal";
import { groundPhoto } from "@/features/match/scene/environment/island/groundTextures";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { FIRE } from "./layout";

const RADIUS = 22;
/** Metres one copy of each photo covers. */
const [GRASS_TILE, EARTH_TILE] = [2.6, 1.9];

/** Meadow worn down to bare earth where people walk, scorched and ashy round the fire. */
const COLOUR = /* glsl */ `
{
  vec2 at = vGround;
  vec2 turned = mat2(0.8, -0.6, 0.6, 0.8) * at;
  vec3 meadow = mix(texture2D(uGrass, at / ${GRASS_TILE.toFixed(1)}).rgb, texture2D(uGrass, turned / ${(GRASS_TILE * 3.7).toFixed(1)}).rgb, 0.4);
  vec3 soil = mix(texture2D(uEarth, at / ${EARTH_TILE.toFixed(1)}).rgb, texture2D(uEarth, turned / ${(EARTH_TILE * 3.3).toFixed(1)}).rgb, 0.35);
  float patches = noise(at * 0.9) * 0.6 + noise(at * 2.7 + 9.0) * 0.4;
  vec2 fromFire = at - vec2(${FIRE.x.toFixed(2)}, ${FIRE.z.toFixed(2)});
  // The trodden ground stretches along the row of figures.
  float away = length(fromFire * vec2(0.62, 1.0));
  bareShare = smoothstep(2.6, 1.0, away + (patches - 0.5) * 2.4);
  // Pebbles and trodden clods, darker in their gaps.
  soil *= 0.55 + 0.9 * noise(at * 9.0) * noise(at * 23.0 + 3.0) + 0.45 * noise(at * 3.1);
  float ash = smoothstep(0.75, 0.25, length(fromFire) + (noise(at * 5.0) - 0.5) * 0.35);
  vec3 ground = mix(meadow * vec3(0.85, 1.0, 0.75), soil * 1.15, bareShare);
  ground = mix(ground, vec3(dot(ground, vec3(0.33))) * vec3(0.5, 0.48, 0.47), ash * 0.85);
  ground *= 0.75 + 0.5 * noise(at * 0.35 + 4.0);
  diffuseColor.rgb *= ground;
}
`;

const RELIEF = /* glsl */ `
{
  vec2 meadow = texture2D(uGrassRelief, vGround / ${GRASS_TILE.toFixed(1)}).xy;
  vec2 soil = texture2D(uEarthRelief, vGround / ${EARTH_TILE.toFixed(1)}).xy;
  vec2 bump = mix(meadow, soil, bareShare) * 2.0 - 1.0;
  normal = normalize(normal + (viewMatrix * vec4(bump.x, 0.0, -bump.y, 0.0)).xyz * 1.6);
}
`;

function groundMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 1 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uGrass: { value: groundPhoto("/textures/ground/grass.webp", true) },
      uGrassRelief: { value: groundPhoto("/textures/ground/grass-normal.webp", false) },
      uEarth: { value: groundPhoto("/textures/ground/earth.webp", true) },
      uEarthRelief: { value: groundPhoto("/textures/ground/earth-normal.webp", false) },
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vGround;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec2 vGround;
        uniform sampler2D uGrass, uGrassRelief, uEarth, uEarthRelief;
        float bareShare;
        ${GLSL_NOISE}`,
      )
      .replace("#include <color_fragment>", `#include <color_fragment>\n${COLOUR}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${RELIEF}`);
  };
  material.customProgramCacheKey = () => "campGround";
  return material;
}

export function CampGround() {
  const material = useDisposable(useMemo(() => groundMaterial(), []));
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow material={material}>
      <circleGeometry args={[RADIUS, 64]} />
    </mesh>
  );
}
