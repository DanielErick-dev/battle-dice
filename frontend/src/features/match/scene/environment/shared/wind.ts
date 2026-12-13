"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Vector2, Vector4, type Material } from "three";
import { figurePositions } from "../../token/figureTrack";
import { withWetness } from "@/features/shared/three/wetness";
import { smoothstepBetween } from "@/features/characters/shared/easing";

/** How many figures the grass bends away from at once, and how close they must come. */
const FIGURE_SLOTS = 8;
const FIGURE_REACH = 0.9;
/** Grass pressed down where figures passed, and how many seconds it takes to stand back up. */
const PRESSED_SLOTS = 24;
const PRESSED_SECONDS = 7;
/** A new pressed spot every time a figure gets this far from its last one, this wide. */
const PRESSED_STEP = 0.45;
const PRESSED_REACH = 0.55;
/** Every plant's own sway scaled up together (raised after playtests found it too subtle). */
const WIND_BOOST = 1.6;

/** A gust: a band of stronger wind sweeping across the map, how wide, how often and how fast. */
const GUST_WIDTH = 6;
const GUST_EVERY = 11;
const GUST_SPEED = 9;
const GUST_SPAN = 140;

/** One wind for every plant: a time, a direction, a gust band and the figures walking through. */
const WIND = {
  uWindTime: { value: 0 },
  uWindDir: { value: new Vector2(0.86, 0.5) },
  uGustAt: { value: -1000 },
  uFigures: { value: Array.from({ length: FIGURE_SLOTS }, () => new Vector4(0, 0, 0, 0)) },
  /** x, z, reach, how pressed (1 just trodden, 0 stood back up). */
  uPressed: { value: Array.from({ length: PRESSED_SLOTS }, () => new Vector4(0, 0, 0, 0)) },
};

/** The shared wind's uniforms, for effects that ride it (blown leaves) without swaying a mesh. */
export const WIND_UNIFORMS = WIND;
/** Gust band width and how far it travels per second, for effects riding it. */
export const GUST = { width: GUST_WIDTH, speed: GUST_SPEED };

/** Where the grass was trodden: each figure's last spot, and when each slot was pressed. */
const trodden = {
  last: new Map<string, { x: number; z: number }>(),
  at: new Float32Array(PRESSED_SLOTS).fill(-Infinity),
  next: 0,
};

/** How pressed a spot still is `seconds` after it was trodden: flat at first, standing back up slowly. */
export function pressedAfter(seconds: number): number {
  if (seconds < 0 || seconds >= PRESSED_SECONDS) return 0;
  const left = 1 - seconds / PRESSED_SECONDS;
  return left * left;
}

/** How hard the shared wind blows at a spot right now, gusts included (the plants' sway, without the per-plant size). */
export function windStrength(x: number, z: number): number {
  const time = WIND.uWindTime.value;
  const wave =
    Math.sin(x * 0.35 + z * 0.22 + time * 1.6) * 0.5 + Math.sin((-x * 0.61 + z * 0.93) * 0.7 + time * 2.3) * 0.25;
  const across = x * WIND.uWindDir.value.x + z * WIND.uWindDir.value.y;
  const gust = (1 - smoothstepBetween(0, GUST_WIDTH, Math.abs(across - WIND.uGustAt.value))) * 1.4;
  return wave * 0.7 + 0.25 + gust;
}

/** Which way the shared wind blows (x, z), normalised. */
export function windDirection(): Vector2 {
  return WIND.uWindDir.value;
}

/** Forgets every trodden spot: each match's clock starts again at zero. */
function resetTrodden(): void {
  trodden.last.clear();
  trodden.at.fill(-Infinity);
  trodden.next = 0;
  WIND.uPressed.value.forEach((spot) => spot.set(0, 0, 0, 0));
}

/** Ticks the shared wind once a frame and gathers the figures' spots: mount once in the scene. */
export function WindDriver() {
  useEffect(() => {
    resetTrodden();
    return resetTrodden;
  }, []);
  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    WIND.uWindTime.value = time;
    // Each gust starts off one side of the map and runs across it.
    const phase = time % GUST_EVERY;
    WIND.uGustAt.value = phase * GUST_SPEED - GUST_SPAN / 2;
    let slot = 0;
    for (const [id, position] of figurePositions) {
      const last = trodden.last.get(id);
      if (!last || Math.hypot(position.x - last.x, position.z - last.z) > PRESSED_STEP) {
        trodden.last.set(id, { x: position.x, z: position.z });
        // The first sighting only marks where it stands, without pressing a spot.
        if (last) {
          WIND.uPressed.value[trodden.next]?.set(position.x, position.z, PRESSED_REACH, 1);
          trodden.at[trodden.next] = time;
          trodden.next = (trodden.next + 1) % PRESSED_SLOTS;
        }
      }
      if (slot >= FIGURE_SLOTS) continue;
      WIND.uFigures.value[slot]?.set(position.x, position.z, FIGURE_REACH, 1);
      slot++;
    }
    WIND.uPressed.value.forEach((spot, index) => spot.setW(pressedAfter(time - (trodden.at[index] ?? 0))));
    for (; slot < FIGURE_SLOTS; slot++) WIND.uFigures.value[slot]?.setW(0);
  });
  return null;
}

export interface WindOptions {
  /** How far the tip sways, in world units at full wind. */
  sway: number;
  /** The geometry's local height where the sway is full (nothing at the root, the square of the share in between). */
  height: number;
  /** Bends away from passing figures (grass). */
  trodden?: boolean;
  /** Thins out with distance from the camera: blades past the near band shrink into their roots, a random share at a time. */
  thinFar?: boolean;
  /** How dark the root is, shaded by the plant's own leaves (0: no shading), so it sits in the ground. */
  rootShade?: number;
}

/** Thinning (see thinFar): full up to the first distance, down to the kept share at the second. */
const THIN = { near: 22, far: 70, kept: 0.3 };

const WIND_PARS = /* glsl */ `
  uniform float uWindTime;
  uniform vec2 uWindDir;
  uniform float uGustAt;
  uniform vec4 uFigures[${FIGURE_SLOTS}];
  uniform vec4 uPressed[${PRESSED_SLOTS}];
  varying float vWindRise;
`;

/** The world position bent by the wind (and, `trodden`, by figures) before it's projected. */
function windVertex({ sway, height, trodden = false, thinFar = false }: WindOptions): string {
  return /* glsl */ `
    vec4 windLocal = vec4(transformed, 1.0);
    vec4 windRoot = vec4(0.0, 0.0, 0.0, 1.0);
    #ifdef USE_INSTANCING
      windLocal = instanceMatrix * windLocal;
      windRoot = instanceMatrix * windRoot;
    #endif
    vec4 windWorld = modelMatrix * windLocal;
    windRoot = modelMatrix * windRoot;
    ${
      thinFar
        ? `{
      // Each blade keeps a fixed random rank: the farther, the fewer ranks stay, shrinking (not popping) as they go.
      float thinKeep = 1.0 - smoothstep(${THIN.near.toFixed(1)}, ${THIN.far.toFixed(1)}, distance(cameraPosition, windRoot.xyz)) * ${(1 - THIN.kept).toFixed(2)};
      float thinRank = fract(sin(dot(windRoot.xz, vec2(12.9898, 78.233))) * 43758.5453);
      windWorld.xyz = mix(windRoot.xyz, windWorld.xyz, smoothstep(0.0, 0.12, thinKeep - thinRank));
    }`
        : ""
    }
    float windBend = clamp(position.y / ${height.toFixed(3)}, 0.0, 1.0);
    vWindRise = windBend;
    windBend *= windBend;
    vec2 windAt = windWorld.xz;
    float windWave = sin(dot(windAt, vec2(0.35, 0.22)) + uWindTime * 1.6) * 0.5
      + sin(dot(windAt, vec2(-0.61, 0.93)) * 0.7 + uWindTime * 2.3) * 0.25;
    float windGust = (1.0 - smoothstep(0.0, ${GUST_WIDTH.toFixed(1)}, abs(dot(windAt, uWindDir) - uGustAt))) * 1.4;
    vec2 windPush = uWindDir * (windWave * 0.7 + 0.25 + windGust) * ${(sway * WIND_BOOST).toFixed(3)} * windBend;
    ${
      trodden
        ? `for (int i = 0; i < ${FIGURE_SLOTS}; i++) {
      vec2 away = windAt - uFigures[i].xy;
      float near = (1.0 - smoothstep(0.0, uFigures[i].z, length(away))) * uFigures[i].w;
      windPush += normalize(away + vec2(0.0001)) * near * 0.35 * windBend;
      windWorld.y -= near * 0.12 * windBend;
    }
    for (int i = 0; i < ${PRESSED_SLOTS}; i++) {
      if (uPressed[i].w <= 0.0) continue;
      float trodden = (1.0 - smoothstep(0.0, uPressed[i].z, length(windAt - uPressed[i].xy))) * uPressed[i].w;
      windWorld.y -= trodden * 0.1 * windBend;
      windPush *= 1.0 - trodden * 0.8;
    }`
        : ""
    }
    windWorld.xz += windPush;
    // Leaves flutter on their own, quick and small, and thrash as a gust goes through.
    float flutter = sin(uWindTime * 7.0 + dot(windWorld.xyz, vec3(3.1, 2.3, 2.7))) * (0.35 + windGust * 1.2) * windBend;
    windWorld.xyz += vec3(flutter, flutter * 0.4, -flutter * 0.7) * ${(sway * 0.05).toFixed(4)};
    vec4 mvPosition = viewMatrix * windWorld;
    gl_Position = projectionMatrix * mvPosition;
  `;
}

/** Leaves and blades let light through: glowing when lit from behind, never black on their shaded side. */
const TRANSLUCENT_FRAGMENT = /* glsl */ `
#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
  {
    vec3 toLight = directionalLights[0].direction;
    float behind = pow(max(dot(normalize(-vViewPosition), toLight), 0.0), 3.0);
    float away = max(-dot(normal, toLight), 0.0);
    reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * (behind * 0.9 + away * 0.25);
  }
#endif
`;

/** A copy of `material` swaying in the shared wind (see WindDriver), letting light through its leaves. */
export function withWind<M extends Material>(material: M, options: WindOptions): M {
  const swaying = material.clone() as M;
  swaying.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, WIND);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${WIND_PARS}`)
      .replace("#include <project_vertex>", windVertex(options));
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vWindRise;")
      .replace("#include <lights_fragment_end>", TRANSLUCENT_FRAGMENT)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        diffuseColor.rgb *= mix(${(1 - (options.rootShade ?? 0)).toFixed(2)}, 1.0, smoothstep(0.0, 0.55, vWindRise));`,
      );
  };
  // Each sway gets its own program; the same sway shares one.
  swaying.customProgramCacheKey = () =>
    `wind4:${options.sway}:${options.height}:${options.trodden ? 1 : 0}:${options.thinFar ? 1 : 0}:${options.rootShade ?? 0}`;
  return withWetness(swaying, 0.6);
}

/** `withWind` kept for the component's life. */
export function useWind<M extends Material>(material: M, options: WindOptions): M {
  const { sway, height, trodden, thinFar, rootShade } = options;
  return useMemo(
    () => withWind(material, { sway, height, trodden, thinFar, rootShade }),
    [material, sway, height, trodden, thinFar, rootShade],
  );
}
