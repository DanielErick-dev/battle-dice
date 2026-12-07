import type { MeshStandardMaterial, WebGLProgramParametersWithUniforms } from "three";
import type { SlabMask } from "./slabMask";

/** Collapses the merged road's slabs whose tile the mask sets apart, so they aren't drawn twice. */
export function withSlabMask(material: MeshStandardMaterial, mask: SlabMask): MeshStandardMaterial {
  const uniforms = { slabMask: { value: mask.texture }, slabMaskSize: { value: mask.size } };
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer) => {
    previous.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float slabTile;\nuniform sampler2D slabMask;\nuniform float slabMaskSize;",
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        if (texture2D(slabMask, vec2((slabTile + 0.5) / slabMaskSize, 0.5)).r > 0.5) transformed = vec3(0.0);`,
      );
  };
  const previousKey = material.customProgramCacheKey.bind(material);
  material.customProgramCacheKey = () => `${previousKey()}|slabMask`;
  return material;
}
