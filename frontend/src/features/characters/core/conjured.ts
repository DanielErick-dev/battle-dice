import { useMemo } from "react";
import type { Color, MeshStandardMaterial, WebGLProgramParametersWithUniforms } from "three";
import { useDisposable } from "../shared/disposal";

const HEAD = /* glsl */ `
uniform float uFormed;
uniform float uGrain;
uniform vec3 uEmber;
varying vec3 vAsModelled;
float speck(vec3 cell) { return fract(sin(dot(cell, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float specks(vec3 at) {
  vec3 cell = floor(at);
  vec3 f = fract(at);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(speck(cell), speck(cell + vec3(1, 0, 0)), f.x), mix(speck(cell + vec3(0, 1, 0)), speck(cell + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(speck(cell + vec3(0, 0, 1)), speck(cell + vec3(1, 0, 1)), f.x), mix(speck(cell + vec3(0, 1, 1)), speck(cell + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
`;

/** Holes open and close in it with `uFormed`, their edges burning in the caster's colour. */
const BURN = /* glsl */ `
#include <emissivemap_fragment>
if (uFormed < 0.999) {
  float grain = 0.65 * specks(vAsModelled * uGrain) + 0.35 * specks(vAsModelled * uGrain * 2.7);
  float left = uFormed * 1.25 - grain;
  if (left < 0.0) discard;
  totalEmissiveRadiance += uEmber * (1.0 - smoothstep(0.0, 0.22, left)) * (1.0 - uFormed * 0.6);
}
`;

/** Patches holes about a tenth of `size` (the prop's longest side as modelled) into `material`; the uniform drives it. */
export function conjure(material: MeshStandardMaterial, ember: Color, size: number): { value: number } {
  const formed = { value: 0 };
  const previous = material.onBeforeCompile;
  const key = `${material.customProgramCacheKey()}|conjured`;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer) => {
    previous.call(material, shader, renderer);
    Object.assign(shader.uniforms, { uFormed: formed, uGrain: { value: 10 / size }, uEmber: { value: ember } });
    shader.vertexShader = `varying vec3 vAsModelled;\n${shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvAsModelled = position;",
    )}`;
    shader.fragmentShader = HEAD + shader.fragmentShader.replace("#include <emissivemap_fragment>", BURN);
  };
  material.customProgramCacheKey = () => key;
  return formed;
}

/** A prop's material that forms out of embers and burns away into them (`form`: 0 nothing there, 1 whole). */
export function useConjured(source: MeshStandardMaterial, ember: Color, size: number) {
  const conjured = useMemo(() => {
    const material = source.clone();
    const formed = conjure(material, ember, size);
    const form = (amount: number) => {
      formed.value = amount;
    };
    return { material, form };
  }, [source, ember, size]);
  useDisposable(conjured.material);
  return conjured;
}
