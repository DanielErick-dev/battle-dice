import type { Material } from "three";
import { glslValueNoise } from "@/features/shared/three/glslNoise";
import { worldSurface } from "../../environment/shared/lampGlow";
import { groundPhoto } from "../../environment/island/groundTextures";
import { RUNNEL } from "./hellLand";
import { withSurface, WRAPPED_PHOTO } from "./surface";

/** Cooled plates of lava and the cracks between them, shared by the rock and the lake. */
export const CRUST_GLSL = /* glsl */ `
${glslValueNoise("crust", [97.3, 211.9])}
vec2 crustSeed(vec2 cell) {
  return fract(sin(vec2(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)))) * 43758.5453);
}
// x: how far to the nearest crack (0 on it); y: a number of the plate's own.
vec2 crustPlate(vec2 p) {
  vec2 cell = floor(p);
  vec2 within = p - cell;
  vec2 nearest = vec2(0.0);
  vec2 owner = vec2(0.0);
  float best = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 step_ = vec2(float(i), float(j));
    vec2 to = step_ + 0.1 + 0.8 * crustSeed(cell + step_) - within;
    float d = dot(to, to);
    if (d < best) { best = d; nearest = to; owner = cell + step_; }
  }
  float edge = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 step_ = vec2(float(i), float(j));
    vec2 to = step_ + 0.1 + 0.8 * crustSeed(cell + step_) - within;
    vec2 apart = to - nearest;
    if (dot(apart, apart) > 0.0001) edge = min(edge, dot(0.5 * (nearest + to), normalize(apart)));
  }
  return vec2(edge, crustSeed(owner + 7.0).x);
}
// Bent, so no crack runs straight.
vec2 crustBend(vec2 p) {
  return p + (vec2(crustNoise(p * 1.7), crustNoise(p * 1.7 + 31.0)) - 0.5) * 0.7
           + (vec2(crustNoise(p * 5.3), crustNoise(p * 5.3 + 17.0)) - 0.5) * 0.16;
}
// What something this hot glows like, 0 cold to 1: dull red, orange, then yellow-white.
vec3 crustHeat(float heat) {
  return vec3(2.9, 0.0, 0.0) * smoothstep(0.0, 0.6, heat) + vec3(0.0, 1.25, 0.0) * heat * heat * heat
       + vec3(0.0, 0.0, 0.28) * pow(max(heat, 0.0), 7.0);
}
`;

/** Average brightness of the rock photo (linear): dividing by it leaves just its light and dark. */
const ROCK_LUMA = 0.111;

const HEAD = /* glsl */ `
varying float vFirelight;
varying float vCalm;
varying vec3 vWay;
uniform sampler2D rockPhoto;
uniform sampler2D rockRelief;
uniform float crustTime;
${WRAPPED_PHOTO}
${CRUST_GLSL}
float moltenLight(out float plate) {
  vec2 p = crustBend((vSurfaceWorld.xz + vSurfaceWorld.y * vec2(0.45, 0.3)) * 0.62);
  vec2 crust = crustPlate(p);
  plate = crust.y;
  // Open only in stretches, and wider the nearer the lake.
  float low = 1.0 - smoothstep(-0.9, 1.0, vSurfaceWorld.y);
  float stretch = smoothstep(0.42, 0.68, crustNoise(vSurfaceWorld.xz * 0.21 + 11.0));
  float open = max(stretch, low * 0.9);
  float width = 0.02 + 0.05 * open;
  float breath = 0.8 + 0.2 * sin(crustTime * 0.9 + crustNoise(p * 0.4) * 12.0);
  return open * breath * (1.0 - smoothstep(0.0, width, crust.x)) * (1.0 - vCalm);
}
// Lava down both sides of the way and in the splits between its slabs, skinned over in stretches. x: heat; y: char.
vec2 wayLava() {
  if (vWay.z < 0.5) return vec2(0.0);
  vec2 p = vSurfaceWorld.xz;
  float ragged = crustNoise(p * 1.9) * 0.6 + crustNoise(p * 6.0 + 9.0) * 0.4 - 0.5;
  float open = smoothstep(0.3, 0.62, crustNoise(p * 0.33 + 23.0) * 0.75 + crustNoise(p * 1.3 + 3.0) * 0.25);
  float beside = abs(vWay.x - ${RUNNEL.toFixed(2)} - ragged * 0.3);
  float across = abs(vWay.y + ragged * 0.34) + smoothstep(1.45, 1.8, vWay.x) * 0.4;
  float melt = max(1.0 - smoothstep(0.02, 0.05 + 0.17 * open, beside), 1.0 - smoothstep(0.0, 0.1 + 0.05 * open, across));
  // Skin drifting on it, thin enough to glow through.
  float skin = crustNoise(vec2(vWay.x * 7.0, dot(p, vec2(2.3, 2.9)) - crustTime * 0.22)) * 0.6 + crustNoise(p * 8.0 - crustTime * 0.12) * 0.4;
  float heat = melt * mix(0.45, 1.0, open) * mix(0.5, 1.0, smoothstep(0.3, 0.62, skin));
  return vec2(heat, 1.0 - smoothstep(0.05, 0.42, min(beside, across)));
}
`;

const COLOUR = /* glsl */ `
float moltenPlate;
float moltenHeat = moltenLight(moltenPlate);
vec2 moltenWay = wayLava();
moltenHeat = max(moltenHeat, moltenWay.x);
{
  vec3 up = normalize(vSurfaceNormal + vec3(0.0, 1e-5, 0.0));
  float photo = photoLuma(wrappedPhoto(rockPhoto, vSurfaceWorld / 3.4)) / ${ROCK_LUMA.toFixed(3)};
  float fine = photoLuma(wrappedPhoto(rockPhoto, vSurfaceWorld.zyx / 1.1 + 0.4)) / ${ROCK_LUMA.toFixed(3)};
  diffuseColor.rgb *= pow(photo, 1.25) * 0.65 + fine * 0.35;
  diffuseColor.rgb *= 0.75 + moltenPlate * 0.5;
  // Ash settles on what faces the sky, in drifts; soot blackens the cracks.
  float ash = smoothstep(0.75, 0.97, up.y) * smoothstep(0.45, 0.75, crustNoise(vSurfaceWorld.xz * 0.8) * 0.7 + crustNoise(vSurfaceWorld.xz * 4.0) * 0.3);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.092, 0.088) * (0.6 + fine * 0.4), ash * 0.6);
  // Charred round what flows through it.
  diffuseColor.rgb *= 1.0 - 0.65 * moltenWay.y;
}
`;

const ROUGHNESS = /* glsl */ `
// Some plates cooled to glass.
roughnessFactor = mix(0.95, 0.5, smoothstep(0.7, 0.95, moltenPlate));
`;

const RELIEF = /* glsl */ `
{
  vec3 bump = wrappedBump(rockRelief, vSurfaceWorld / 3.4) + wrappedBump(rockRelief, vSurfaceWorld.zyx / 1.1 + 0.4).zyx * 0.6;
  normal = normalize(normal + (viewMatrix * vec4(bump, 0.0)).xyz * 1.1);
}
`;

const GLOW = /* glsl */ `
{
  totalEmissiveRadiance += crustHeat(moltenHeat);
  // The lake's own light on the foot of the cliffs, strongest on what leans over it.
  float near = 1.0 - smoothstep(-0.9, 1.3, vSurfaceWorld.y);
  float lit = near * near * (1.0 - 0.8 * max(normalize(vSurfaceNormal + vec3(0.0, 1e-5, 0.0)).y, 0.0));
  float flicker = 0.85 + 0.15 * crustNoise(vec2(crustTime * 1.7, vSurfaceWorld.x * 0.4));
  totalEmissiveRadiance += diffuseColor.rgb * vec3(9.0, 1.9, 0.3) * lit * flicker;
  // The runnels' own light on their banks.
  totalEmissiveRadiance += diffuseColor.rgb * vec3(6.0, 0.9, 0.09) * moltenWay.y * flicker;
  // The fires' light on the rock round them: it breathes, never strobes.
  float dance = 0.82 + 0.26 * crustNoise(vec2(crustTime * 2.2, vSurfaceWorld.x * 0.6 + vSurfaceWorld.z * 0.4));
  totalEmissiveRadiance += diffuseColor.rgb * vec3(5.5, 0.85, 0.08) * vFirelight * vFirelight * dance;
}
`;

/** Basalt: photographed rock gone black, cooled in plates with lava still showing between some of them. */
export function withMoltenRock<T extends Material>(material: T): T {
  return withSurface(material, {
    key: "molten",
    // Pieces without one of these attributes read 0.
    vertex: {
      head: "attribute float aFirelight;\nattribute float aCalm;\nattribute vec3 aWay;\nvarying float vFirelight;\nvarying float vCalm;\nvarying vec3 vWay;",
      main: "vFirelight = aFirelight;\nvCalm = aCalm;\nvWay = aWay;",
    },
    uniforms: {
      rockPhoto: { value: groundPhoto("/textures/ground/rock.webp", true) },
      rockRelief: { value: groundPhoto("/textures/ground/rock-normal.webp", false) },
      crustTime: worldSurface.worldTime,
    },
    head: HEAD,
    colour: COLOUR,
    roughness: ROUGHNESS,
    relief: RELIEF,
    glow: GLOW,
  });
}

const BONE_HEAD = /* glsl */ `
uniform sampler2D rockPhoto;
uniform sampler2D rockRelief;
${WRAPPED_PHOTO}
${glslValueNoise("bone", [61.7, 143.1])}
`;

const BONE_COLOUR = /* glsl */ `
{
  // Stretched along the bone (they stand up): weathered grain, pits, and soot climbing from the foot.
  vec3 p = vSurfaceWorld * vec3(1.0, 0.25, 1.0);
  float grain = photoLuma(wrappedPhoto(rockPhoto, p / 0.9)) / ${ROCK_LUMA.toFixed(3)};
  float stain = boneNoise(vSurfaceWorld.xy * 1.3 + vSurfaceWorld.z);
  diffuseColor.rgb *= (0.5 + grain * 0.5) * (0.65 + stain * 0.5);
  float soot = 1.0 - smoothstep(0.6, 3.2, vSurfaceWorld.y + stain * 1.2);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.2, 0.16, 0.14), soot * 0.85);
}
`;

const BONE_RELIEF = /* glsl */ `
normal = normalize(normal + (viewMatrix * vec4(wrappedBump(rockRelief, vSurfaceWorld * vec3(1.0, 0.25, 1.0) / 0.9), 0.0)).xyz * 0.5);
`;

/** Old bone, grained and pitted, sooty at the foot. */
export function withOldBone<T extends Material>(material: T): T {
  return withSurface(material, {
    key: "bone",
    uniforms: {
      rockPhoto: { value: groundPhoto("/textures/ground/rock.webp", true) },
      rockRelief: { value: groundPhoto("/textures/ground/rock-normal.webp", false) },
    },
    head: BONE_HEAD,
    colour: BONE_COLOUR,
    relief: BONE_RELIEF,
  });
}
