import type { Material, WebGLProgramParametersWithUniforms } from "three";
import { worldSurface } from "./lampGlow";
import { glslValueNoise } from "@/features/shared/three/glslNoise";

const pooled = new WeakSet<Material>();

/** Rain puddles on flat ground (see the scene README); `cover` is a GLSL 0-1 expression for where water may pool. */
export function withPuddles<T extends Material>(material: T, cover = "1.0"): T {
  if (pooled.has(material)) return material;
  pooled.add(material);
  const uniforms = {
    puddleWet: worldSurface.worldWet,
    puddleRain: worldSurface.worldRain,
    puddleTime: worldSurface.worldTime,
  };
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer) => {
    previous.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPuddleWorld;\nvarying float vPuddleUp;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vPuddleWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vPuddleUp = normalize(mat3(modelMatrix) * objectNormal).y;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${HEAD}`)
      // After the colour and its photos, whoever replaced the colour chunk itself.
      .replace("#include <alphamap_fragment>", `${colour(cover)}\n#include <alphamap_fragment>`)
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.04, puddle);`,
      )
      // After every bump on the surface, so the water lies flat over them.
      .replace("#include <clearcoat_normal_fragment_maps>", `${NORMAL}\n#include <clearcoat_normal_fragment_maps>`);
  };
  const previousKey = material.customProgramCacheKey.bind(material);
  material.customProgramCacheKey = () => `${previousKey()}|puddles:${cover}`;
  return material;
}

const HEAD = /* glsl */ `
varying vec3 vPuddleWorld;
varying float vPuddleUp;
uniform float puddleWet;
uniform float puddleRain;
uniform float puddleTime;
${glslValueNoise("puddle", [41.3, 289.1])}
// One raindrop's ring per cell, spreading and fading: the push it gives the surface's slope.
vec2 puddleRings(vec2 p, float t) {
  vec2 cell = floor(p);
  vec2 centre = vec2(puddleHash(cell + 1.3), puddleHash(cell + 7.1)) * 0.6 + 0.2;
  float age = fract(t * 1.3 + puddleHash(cell));
  vec2 offset = fract(p) - centre;
  float r = length(offset);
  float front = age * 0.45;
  float ring = sin((r - front) * 50.0) * (1.0 - age) * smoothstep(0.12, 0.0, abs(r - front));
  return offset / max(r, 0.001) * ring;
}
`;

function colour(cover: string): string {
  return /* glsl */ `
  float puddle = 0.0;
  if (puddleWet > 0.01) {
    float pools = puddleNoise(vPuddleWorld.xz * 0.45) * 0.65 + puddleNoise(vPuddleWorld.xz * 1.3 + 5.0) * 0.35;
    float level = 1.0 - puddleWet * 0.42;
    puddle = smoothstep(level, level + 0.05, pools) * smoothstep(0.93, 0.99, vPuddleUp) * clamp(${cover}, 0.0, 1.0);
    // Darker for the water over it, its edge a damp rim.
    diffuseColor.rgb *= mix(1.0, 0.5, puddle);
  }`;
}

const NORMAL = /* glsl */ `
if (puddle > 0.0) {
  vec2 rings = (puddleRings(vPuddleWorld.xz * 3.0, puddleTime) + puddleRings(vPuddleWorld.xz * 4.3 + 0.5, puddleTime * 1.1)) * puddleRain;
  vec3 water = normalize(vec3(rings.x * 0.25, 1.0, rings.y * 0.25));
  normal = normalize(mix(normal, (viewMatrix * vec4(water, 0.0)).xyz, puddle));
}
`;
