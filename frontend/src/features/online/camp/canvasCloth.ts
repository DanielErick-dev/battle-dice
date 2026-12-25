import { DoubleSide, MeshStandardMaterial } from "three";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";

/** Waxed canvas: a weave, sewn panels with their hems, creases pulled from the pegs, damp and mud at the foot. */
const PARS = /* glsl */ `
varying vec2 vCloth;
${GLSL_NOISE}
// How high the cloth stands at a spot (u down the slope, v along the ridge).
float clothHeight(vec2 at) {
  float pulled = noise(vec2(at.y * 9.0 + at.x * 2.0, at.x * 2.2)) * 0.6 + noise(vec2(at.y * 24.0 - at.x * 4.0, at.x * 3.5)) * 0.25;
  vec2 panel = abs(fract(vec2(at.x, at.y * 3.0)) - 0.5);
  float seam = smoothstep(0.478, 0.49, panel.y) + smoothstep(0.945, 0.96, at.x) * smoothstep(1.0, 0.985, at.x);
  return pulled * 0.03 + seam * 0.006;
}
`;

const COLOUR = /* glsl */ `
{
  vec2 threads = vCloth * vec2(260.0, 420.0);
  float weave = 0.5 + 0.25 * sin(threads.x) + 0.25 * sin(threads.y);
  // Threads finer than a pixel fade to their average instead of shimmering.
  weave = mix(weave, 0.5, clamp(length(fwidth(threads)) * 0.35, 0.0, 1.0));
  float stains = noise(vCloth * vec2(3.0, 5.0)) * 0.6 + noise(vCloth * vec2(9.0, 13.0) + 5.0) * 0.4;
  float mud = smoothstep(0.72, 1.02, vCloth.x + (stains - 0.5) * 0.35);
  vec2 stitch = abs(fract(vec2(vCloth.x * 60.0, vCloth.y * 3.0)) - 0.5);
  float thread = smoothstep(0.466, 0.47, stitch.y) * smoothstep(0.476, 0.472, stitch.y) * step(stitch.x, 0.3);
  diffuseColor.rgb *= (0.82 + weave * 0.3) * (0.66 + stains * 0.55) * (1.0 - thread * 0.5);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.04, 0.026), mud * 0.7);
}
`;

const RELIEF = /* glsl */ `
{
  float here = clothHeight(vCloth);
  vec3 across = dFdx(-vViewPosition);
  vec3 up = dFdy(-vViewPosition);
  vec3 r1 = cross(up, normal);
  vec3 r2 = cross(normal, across);
  float turn = dot(across, r1);
  vec3 slope = sign(turn) * (dFdx(here) * r1 + dFdy(here) * r2);
  normal = normalize(abs(turn) * normal - slope * 0.9);
}
`;

export function canvasCloth(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.92, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 aCloth;\nvarying vec2 vCloth;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCloth = aCloth;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${PARS}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${COLOUR}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${RELIEF}`);
  };
  material.customProgramCacheKey = () => "campCanvas";
  return material;
}
