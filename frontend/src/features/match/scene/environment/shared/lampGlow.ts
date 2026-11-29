import { CanvasTexture, type Material, type Texture, Vector4 } from "three";
import { seededRandom } from "@/game/domain/core/random";

/**
 * The warm pools of light the lamp posts throw on the ground, painted once into a map laid over the map's
 * whole extent and added in the materials of the ground, the road and its slabs: no real lights, one lookup.
 */
export const lampGlow = {
  lampGlowMap: { value: null as Texture | null },
  /** The map's extent on the ground: min x, min z, width, depth. */
  lampGlowBounds: { value: new Vector4(0, 0, 1, 1) },
  /** 0 on maps without lamps. */
  lampGlowStrength: { value: 0 },
};

/** The weather on the same surfaces, set each frame by WorldWeather: rain-soaked, cloud-shaded, lamps off by day. */
export const worldSurface = {
  worldWet: { value: 0 },
  /** How dark a passing cloud's shadow is (0 = none). */
  worldCloud: { value: 0 },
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
): CanvasTexture {
  const scale = Math.min(PIXELS_PER_UNIT, MAX_CANVAS / Math.max(bounds.width, bounds.depth));
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(bounds.width * scale);
  canvas.height = Math.ceil(bounds.depth * scale);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Opaque black under the pools: on a clear canvas the faint rims are stored unpremultiplied, at full colour,
    // and the pools end in a hard, flickering edge.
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
        ctx.scale(POOL_STRETCH.along, POOL_STRETCH.across);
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
        uniform float worldWet;
        uniform float worldCloud;
        uniform float worldTime;
        uniform float worldLamps;
        float cloudNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
          float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
          float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
          float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        // Soaked ground darkens.
        diffuseColor.rgb *= 1.0 - worldWet * 0.35;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        #ifdef STANDARD
          roughnessFactor = mix(roughnessFactor, 0.18, worldWet * 0.85);
        #endif`,
      )
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
        if (worldCloud > 0.0) {
          vec2 drift = vLampXZ * 0.022 + worldTime * vec2(0.03, 0.012);
          float cover = cloudNoise(drift) * 0.65 + cloudNoise(drift * 2.3 + 7.0) * 0.35;
          float shade = 1.0 - worldCloud * smoothstep(0.42, 0.68, cover);
          reflectedLight.directDiffuse *= shade;
          reflectedLight.directSpecular *= shade;
        }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        if (lampGlowStrength > 0.0) {
          vec2 lampUv = (vLampXZ - lampGlowBounds.xy) / lampGlowBounds.zw;
          vec3 pool = texture2D(lampGlowMap, vec2(lampUv.x, 1.0 - lampUv.y)).rgb;
          // Mostly lighting what lies there, plus a faint haze so even dark earth shows the pool.
          // Wet ground mirrors the lamps, so their pools grow brighter in the rain.
          totalEmissiveRadiance += pool * (diffuseColor.rgb * 1.2 + 0.015 + worldWet * 0.05) * lampGlowStrength * worldLamps;
        }`,
      );
  };
  material.customProgramCacheKey = () => "lampGlow2";
  return material;
}
