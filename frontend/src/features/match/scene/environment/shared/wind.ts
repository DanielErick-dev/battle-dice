"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { Vector2, Vector4, type Material } from "three";
import { figurePositions } from "../../token/figureTrack";

/** How many figures the grass bends away from at once, and how close they must come. */
const FIGURE_SLOTS = 8;
const FIGURE_REACH = 0.9;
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
};

/** Ticks the shared wind once a frame and gathers the figures' spots: mount once in the scene. */
export function WindDriver() {
  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    WIND.uWindTime.value = time;
    // Each gust starts off one side of the map and runs across it.
    const phase = time % GUST_EVERY;
    WIND.uGustAt.value = phase * GUST_SPEED - GUST_SPAN / 2;
    let slot = 0;
    for (const position of figurePositions.values()) {
      if (slot >= FIGURE_SLOTS) break;
      WIND.uFigures.value[slot]?.set(position.x, position.z, FIGURE_REACH, 1);
      slot++;
    }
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
}

const WIND_PARS = /* glsl */ `
  uniform float uWindTime;
  uniform vec2 uWindDir;
  uniform float uGustAt;
  uniform vec4 uFigures[${FIGURE_SLOTS}];
`;

/** The world position bent by the wind (and, `trodden`, by figures) before it's projected. */
function windVertex({ sway, height, trodden = false }: WindOptions): string {
  return /* glsl */ `
    vec4 windLocal = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      windLocal = instanceMatrix * windLocal;
    #endif
    vec4 windWorld = modelMatrix * windLocal;
    float windBend = clamp(position.y / ${height.toFixed(3)}, 0.0, 1.0);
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
    }`
        : ""
    }
    windWorld.xz += windPush;
    vec4 mvPosition = viewMatrix * windWorld;
    gl_Position = projectionMatrix * mvPosition;
  `;
}

/** A copy of `material` swaying in the shared wind (see WindDriver). */
export function withWind<M extends Material>(material: M, options: WindOptions): M {
  const swaying = material.clone() as M;
  swaying.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, WIND);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${WIND_PARS}`)
      .replace("#include <project_vertex>", windVertex(options));
  };
  // Each sway gets its own program; the same sway shares one.
  swaying.customProgramCacheKey = () => `wind:${options.sway}:${options.height}:${options.trodden ? 1 : 0}`;
  return swaying;
}

/** `withWind` kept for the component's life. */
export function useWind<M extends Material>(material: M, options: WindOptions): M {
  const { sway, height, trodden } = options;
  return useMemo(() => withWind(material, { sway, height, trodden }), [material, sway, height, trodden]);
}
