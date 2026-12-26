import { MeshStandardMaterial } from "three";

const SURFACE = /* glsl */ `
varying float vDepth;
varying vec3 vSnowWorld;
varying vec3 vSnowNormal;
// Counted in whole numbers: a sine's rounding would differ between neighbouring cells, and the relief shows every seam.
float snowHash(vec2 cell) {
  uvec2 at = uvec2(ivec2(cell) + 65536);
  uint mixed = at.x * 1597334677u ^ at.y * 3812015801u;
  mixed = (mixed ^ (mixed >> 15u)) * 2654435761u;
  return float((mixed ^ (mixed >> 13u)) >> 8u) / 16777215.0;
}
float snowNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(snowHash(i), snowHash(i + vec2(1.0, 0.0)), f.x),
             mix(snowHash(i + vec2(0.0, 1.0)), snowHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// Seen from above where it lies flat and from the side where it's steep, or a slope would show streaks.
float snowPattern(vec3 p, float scale) {
  float flat_ = smoothstep(0.45, 0.8, abs(normalize(vSnowNormal).y));
  float above = flat_ > 0.0 ? snowNoise(p.xz * scale) : 0.0;
  float aside = flat_ < 1.0 ? snowNoise(vec2(p.x * 0.8 + p.z * 0.9, p.y * 1.2) * scale) : 0.0;
  return mix(aside, above, flat_);
}
// Grains, crust and the small dunes the wind leaves, as a height.
float snowRelief(vec3 p) {
  return snowPattern(p * vec3(1.0, 1.0, 1.8), 5.0) * 0.03 + snowPattern(p, 19.0) * 0.012 + snowPattern(p, 58.0) * 0.004;
}
`;

/**
 * Snow lit like snow: shaded blue in its hollows, grainy up close, glinting as the view moves, and frayed into the
 * ground where it runs thin. For geometry with an `aDepth` (see snowBlanket).
 */
export function snowMaterial({ color, shade, glow = 0 }: { color: string; shade: string; glow?: number }) {
  // Below pure white: brighter, the day sun pushes it past the bloom threshold and its grain is lost.
  const material = new MeshStandardMaterial({ color, roughness: 0.88, emissive: shade, emissiveIntensity: glow });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float aDepth;\nvarying float vDepth;\nvarying vec3 vSnowWorld;\nvarying vec3 vSnowNormal;",
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vDepth = aDepth;
        vSnowWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vSnowNormal = mat3(modelMatrix) * objectNormal;`,
      );
    const after = (step: string, code: string) => {
      shader.fragmentShader = shader.fragmentShader.replace(`#include <${step}>`, `#include <${step}>\n${code}`);
    };
    after("common", SURFACE);
    after(
      "map_fragment",
      /* glsl */ `
      // The thinner it lies, the more of the ground's own bumps come through it.
      float grain = snowPattern(vSnowWorld, 34.0) * 0.55 + snowPattern(vSnowWorld, 11.0) * 0.45;
      float lies = vDepth - grain * 0.034;
      if (lies < 0.0) discard;
      float hollow = snowPattern(vSnowWorld * vec3(1.0, 1.0, 1.8), 5.0) * 0.6 + snowPattern(vSnowWorld + 3.0, 2.3) * 0.4;
      diffuseColor.rgb *= mix(vec3(0.74, 0.83, 0.94), vec3(1.0), smoothstep(0.15, 0.7, hollow));
      // Its thin rim is wet and grey with what it lies on.
      diffuseColor.rgb *= mix(vec3(0.62, 0.66, 0.7), vec3(1.0), smoothstep(0.0, 0.028, lies));`,
    );
    after(
      "normal_fragment_maps",
      /* glsl */ `
      {
        const float APART = 0.012;
        float here = snowRelief(vSnowWorld);
        vec3 slope = vec3(snowRelief(vSnowWorld + vec3(APART, 0.0, 0.0)), snowRelief(vSnowWorld + vec3(0.0, APART, 0.0)),
          snowRelief(vSnowWorld + vec3(0.0, 0.0, APART))) - here;
        slope -= vSnowNormal * dot(slope, vSnowNormal);
        // From afar the grain is smaller than a pixel: it would only shimmer.
        float near = 1.0 - smoothstep(0.004, 0.03, length(fwidth(vSnowWorld)));
        normal = normalize(normal - (viewMatrix * vec4(slope / APART, 0.0)).xyz * (0.35 + 0.65 * near));
      }`,
    );
    after(
      "emissivemap_fragment",
      /* glsl */ `
      {
        // A few grains face the eye at any angle: they light up and go out as the view moves.
        vec2 cell = floor(vec2(vSnowWorld.x + vSnowWorld.y * 0.73, vSnowWorld.z + vSnowWorld.y * 0.58) * 90.0);
        vec3 toEye = normalize(cameraPosition - vSnowWorld);
        float turn = fract(snowHash(cell) * 7.0 + dot(toEye, vec3(9.0, 13.0, 11.0)));
        float near = 1.0 - smoothstep(0.006, 0.02, length(fwidth(vSnowWorld)));
        totalEmissiveRadiance += vec3(0.75, 0.88, 1.0) * step(0.985, turn) * step(0.8, snowHash(cell + 3.0)) * near * 0.25;
      }`,
    );
  };
  material.customProgramCacheKey = () => "fairySnow";
  return material;
}
