import type { Material, WebGLProgramParametersWithUniforms } from "three";
import { groundPhoto } from "../island/groundTextures";
import { glslValueNoise } from "@/features/shared/three/glslNoise";

const worn = new WeakSet<Material>();

/** Weathers stone in world space so no two slabs match: photographed relief, stains and moss (see the README). */
export function withStoneWear<T extends Material>(material: T): T {
  if (worn.has(material)) return material;
  worn.add(material);
  const uniforms = { stoneRelief: { value: groundPhoto("/textures/ground/rock-normal.webp", false) } };
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer) => {
    previous.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vStoneWorld;\nvarying vec3 vStoneUp;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vStoneWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vStoneUp = normalize(mat3(modelMatrix) * objectNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${HEAD}`)
      .replace("#include <map_fragment>", `#include <map_fragment>\n${COLOUR}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${RELIEF}`);
  };
  const previousKey = material.customProgramCacheKey.bind(material);
  material.customProgramCacheKey = () => `${previousKey()}|stoneWear`;
  return material;
}

const HEAD = /* glsl */ `
varying vec3 vStoneWorld;
varying vec3 vStoneUp;
uniform sampler2D stoneRelief;
${glslValueNoise("stone", [269.5, 183.3])}
`;

const COLOUR = /* glsl */ `
{
  vec2 p = vStoneWorld.xz;
  float stain = stoneNoise(p * 0.9) * 0.6 + stoneNoise(p * 3.1 + 4.0) * 0.4;
  diffuseColor.rgb *= 0.78 + stain * 0.32;
  // Moss in the damp patches on stone facing the sky.
  float moss = smoothstep(0.62, 0.8, stoneNoise(p * 0.55 + 9.0) * 0.7 + stoneNoise(p * 4.0) * 0.3);
  moss *= smoothstep(0.75, 0.95, vStoneUp.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.11, 0.15, 0.07) * (0.8 + stain * 0.4), moss * 0.55);
}
`;

const RELIEF = /* glsl */ `
{
  vec2 bump = texture2D(stoneRelief, vStoneWorld.xz / 1.6).xy * 2.0 - 1.0;
  bump += (texture2D(stoneRelief, vStoneWorld.xz / 0.45 + 0.3).xy * 2.0 - 1.0) * 0.5;
  normal = normalize(normal + (viewMatrix * vec4(bump.x, 0.0, bump.y, 0.0)).xyz * 0.55);
}
`;
