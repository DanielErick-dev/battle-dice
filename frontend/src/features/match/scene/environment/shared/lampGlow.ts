import { CanvasTexture, type Material, type Texture, Vector4 } from "three";
import { seededRandom } from "@/game/domain/core/random";

/** Lamp pools painted once into a ground-wide map and added in the ground materials: no real lights, one lookup. */
export const lampGlow = {
  lampGlowMap: { value: null as Texture | null },
  /** The map's extent on the ground: min x, min z, width, depth. */
  lampGlowBounds: { value: new Vector4(0, 0, 1, 1) },
  /** 0 on maps without lamps. */
  lampGlowStrength: { value: 0 },
  /** 1 where the pools are fires (they burn all day and flicker), 0 for the island's lamps (dimmed by day). */
  lampGlowFire: { value: 0 },
  /** Grime round everything planted in the ground, over the same extent (see groundContact). */
  groundContactMap: { value: null as Texture | null },
  groundContactStrength: { value: 0 },
};

/** The weather on the same surfaces, set each frame by WorldWeather: rain-soaked, lamps off by day. */
export const worldSurface = {
  worldWet: { value: 0 },
  /** How hard it rains now, 0 to 1 (raindrop rings in puddles). */
  worldRain: { value: 0 },
  worldTime: { value: 0 },
  /** The lamp pools' share of their full strength: lamps are dimmed by day. */
  worldLamps: { value: 1 },
};

/** Light pools per canvas pixel: a lamp's pool spans a few world units, so this keeps them soft but cheap. */
const PIXELS_PER_UNIT = 8;
const MAX_CANVAS = 2048;
/** A pool stretches along the road and stays narrow across it; a few blobs off its middle break the circle. */
const POOL_STRETCH = { along: 1.5, across: 0.75 };
const POOL_BLOBS = 4;

/** A spot of light on the ground: where its middle falls, and which way the road runs there (radians, in x-z). */
export interface LampPool {
  x: number;
  z: number;
  along: number;
}

/** Paints a soft, uneven warm pool round each spot into a map over `bounds`; overlapping pools never add up. */
export function paintLampPools(
  pools: readonly LampPool[],
  bounds: { minX: number; minZ: number; width: number; depth: number },
  radius: number,
  stretch = POOL_STRETCH,
): CanvasTexture {
  const scale = Math.min(PIXELS_PER_UNIT, MAX_CANVAS / Math.max(bounds.width, bounds.depth));
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(bounds.width * scale);
  canvas.height = Math.ceil(bounds.depth * scale);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Opaque black base: on a clear canvas faint rims store unpremultiplied and the pools end in a flickering edge.
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // The brighter of two pools wins where they meet, so a row of lamps never melts into one bright blot.
    ctx.globalCompositeOperation = "lighten";
    const random = seededRandom(71);
    for (const { x, z, along } of pools) {
      for (let blob = 0; blob < POOL_BLOBS; blob++) {
        const main = blob === 0;
        const size = radius * (main ? 1 : 0.45 + random() * 0.35);
        const [ox, oz] = main ? [0, 0] : [(random() - 0.5) * radius * 1.6, (random() - 0.5) * radius * 0.7];
        ctx.save();
        ctx.translate((x - bounds.minX) * scale, (z - bounds.minZ) * scale);
        ctx.rotate(along);
        ctx.translate(ox * scale, oz * scale);
        ctx.scale(stretch.along, stretch.across);
        const r = size * scale;
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        const peak = main ? 0.55 : 0.3;
        gradient.addColorStop(0, `rgba(255,190,115,${peak})`);
        gradient.addColorStop(0.45, `rgba(255,165,90,${peak * 0.4})`);
        gradient.addColorStop(1, "rgba(255,150,70,0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.restore();
      }
    }
  }
  return new CanvasTexture(canvas);
}

const glowing = new WeakSet<Material>();

/** Lets a standard material take the lamp pools (see lampGlow), before its first render; again is harmless. */
export function withLampGlow<T extends Material>(material: T): T {
  if (glowing.has(material)) return material;
  glowing.add(material);
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    Object.assign(shader.uniforms, lampGlow, worldSurface);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vLampXZ;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 lampWorld = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          lampWorld = instanceMatrix * lampWorld;
        #endif
        vLampXZ = (modelMatrix * lampWorld).xz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec2 vLampXZ;
        uniform sampler2D lampGlowMap;
        uniform vec4 lampGlowBounds;
        uniform float lampGlowStrength;
        uniform float lampGlowFire;
        uniform sampler2D groundContactMap;
        uniform float groundContactStrength;
        uniform float worldWet;
        uniform float worldTime;
        uniform float worldLamps;`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        // Soaked ground darkens.
        diffuseColor.rgb *= 1.0 - worldWet * 0.35;
        if (groundContactStrength > 0.0) {
          vec2 contactUv = (vLampXZ - lampGlowBounds.xy) / lampGlowBounds.zw;
          float grime = texture2D(groundContactMap, vec2(contactUv.x, 1.0 - contactUv.y)).r * groundContactStrength;
          // Darker and browner, as trodden, sheltered earth is.
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.5, 0.45, 0.38), grime);
        }`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        #ifdef STANDARD
          roughnessFactor = mix(roughnessFactor, 0.18, worldWet * 0.85);
        #endif`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        if (lampGlowStrength > 0.0) {
          vec2 lampUv = (vLampXZ - lampGlowBounds.xy) / lampGlowBounds.zw;
          vec3 pool = texture2D(lampGlowMap, vec2(lampUv.x, 1.0 - lampUv.y)).rgb;
          // A faint haze so dark earth still shows the pool; wet ground mirrors the lamps, so pools brighten in rain.
          // Firelight breathes, a little out of step from one pool to the next.
          float fireFlicker = 0.82 + 0.1 * sin(worldTime * 9.0 + vLampXZ.x * 1.3) + 0.08 * sin(worldTime * 15.0 + vLampXZ.y * 1.7);
          float lit = mix(worldLamps, fireFlicker, lampGlowFire);
          totalEmissiveRadiance += pool * (diffuseColor.rgb * 1.2 + 0.015 + worldWet * 0.05) * lampGlowStrength * lit;
        }`,
      );
  };
  // Kept apart from programs patched further (the island ground's photos), which share the lamp pools.
  const previousKey = material.customProgramCacheKey.bind(material);
  material.customProgramCacheKey = () => `${previousKey()}|lampGlow4`;
  return material;
}
