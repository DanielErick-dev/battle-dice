import type { MeshStandardMaterial, WebGLProgramParametersWithUniforms } from "three";

/** The burst of light a hit throws on a figure: its edges burn and its own colours brighten, so its volume stays. */
const STRUCK_GLSL = /* glsl */ `
  #include <emissivemap_fragment>
  if (struckLight > 0.0) {
    float struckEdge = pow(max(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 0.0), 1.8);
    totalEmissiveRadiance += struckLight * (vec3(1.0, 0.86, 0.68) * struckEdge * 1.3 + diffuseColor.rgb * 0.8 + 0.03);
  }`;

const lights = new WeakMap<MeshStandardMaterial, { value: number }>();

/** Splices the hit's light into the material, once; the uniform returned drives it, 0 (off) to 1. */
export function withStruckLight(material: MeshStandardMaterial): { value: number } {
  const known = lights.get(material);
  if (known) return known;
  const light = { value: 0 };
  lights.set(material, light);
  const previous = material.onBeforeCompile;
  // Read now: the default key is made of `onBeforeCompile`, about to change.
  const key = `${material.customProgramCacheKey()}|struck`;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer) => {
    previous.call(material, shader, renderer);
    shader.uniforms.struckLight = light;
    shader.fragmentShader = `uniform float struckLight;\n${shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      STRUCK_GLSL,
    )}`;
  };
  material.customProgramCacheKey = () => key;
  return light;
}
