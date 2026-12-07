import type { Material, WebGLProgramParametersWithUniforms } from "three";
import { glslValueNoise } from "@/features/shared/three/glslNoise";

/** How soaked the world is (0 dry, 1 drenched) and its clock, set each frame by the match's weather; 0 elsewhere. */
export const wetWeather = {
  wetness: { value: 0 },
  time: { value: 0 },
};

const soaked = new WeakSet<Material>();

/** Rain on a standard material: darker and glossy, tops first, with rivulets down its sides; `strength` scales it. */
export function withWetness<T extends Material>(material: T, strength = 1): T {
  if (soaked.has(material)) return material;
  soaked.add(material);
  const uniforms = { wetAmount: wetWeather.wetness, wetTime: wetWeather.time };
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer) => {
    previous.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWetWorld;\nvarying vec3 vWetUp;")
      .replace(
        // After the projection, on a chunk patches like the wind's (which replace project_vertex) leave alone.
        "#include <fog_vertex>",
        `#include <fog_vertex>
        vec4 wetLocal = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wetLocal = instanceMatrix * wetLocal;
        #endif
        vWetWorld = (modelMatrix * wetLocal).xyz;
        vWetUp = normalize(mat3(modelMatrix) * objectNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vWetWorld;
        varying vec3 vWetUp;
        uniform float wetAmount;
        uniform float wetTime;
        ${glslValueNoise("wet", [93.7, 157.3])}`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        float wetGloss = 0.0;
        if (wetAmount > 0.01) {
          float up = clamp(vWetUp.y, 0.0, 1.0);
          float side = 1.0 - abs(vWetUp.y);
          // Rivulets: thin bands that run down the sides, each sliding at its own pace.
          float lane = vWetWorld.x * 11.0 + vWetWorld.z * 11.0;
          float runs = smoothstep(0.72, 0.9, wetNoise(vec2(lane, vWetWorld.y * 2.2 + wetTime * (1.0 + wetHash(vec2(floor(lane))) ))));
          wetGloss = clamp(up * 0.85 + side * 0.35 + runs * side * 0.8, 0.0, 1.0) * wetAmount * ${strength.toFixed(2)};
          roughnessFactor = mix(roughnessFactor, 0.12, wetGloss);
          diffuseColor.rgb *= 1.0 - wetGloss * 0.3;
        }`,
      );
  };
  const previousKey = material.customProgramCacheKey.bind(material);
  material.customProgramCacheKey = () => `${previousKey()}|wet2:${strength}`;
  return material;
}
