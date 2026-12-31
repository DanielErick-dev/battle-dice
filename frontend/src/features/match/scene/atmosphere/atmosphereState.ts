import { Color, type Texture, Vector3, Vector4 } from "three";

/** What the screen-space atmosphere reads each frame, filled by WorldWeather (all zero where no weather falls). */
export const atmosphere = {
  /** How dark a passing cloud's shadow is (0 = none). */
  cloud: 0,
  /** Low mist lying in the hollows and over the water, 0 to 1. */
  mist: 0,
  /** Veils of mist drifting over the sea, thickest at dawn, 0 to 1. */
  seaMist: 0,
  /** Distant haze thickness, 0 to 1. */
  haze: 0,
  /** Seconds of world time, for the drift of clouds and mist. */
  time: 0,
  /** How far rain has closed the clouds into one sheet, 0 to 1. */
  overcast: 0,
  /** The way the key light falls from (it casts the shadows), normalised. */
  sunDirection: new Vector3(7, 14, 8).normalize(),
  /** Towards the sun or moon as drawn in the sky (see IslandWorld's moonPosition), normalised. */
  orbDirection: new Vector3(-0.3, 0.28, -0.8).normalize(),
  /** The light scattered towards the sun in the haze. */
  sunColor: new Color("#fff1da"),
  /** How much the haze glows towards the sun: strong by day, faint under the moon. */
  sunGlow: 0,
  /** Where extra mist pools (hollows, over a stream), red 0 to 1 over `pocketBounds` (min x, min z, width, depth); null on maps without. */
  pocketMap: null as Texture | null,
  pocketBounds: new Vector4(0, 0, 1, 1),
};

export type AtmosphereState = typeof atmosphere;

/** How thick low mist lies at an hour: heavy at night and dawn, thin by day, thicker in and after rain. */
export function mistFor(daylight: number, twilight: number, wetness: number): number {
  return Math.min(1, 0.55 - daylight * 0.35 + twilight * 0.15 + wetness * 0.3);
}

/** Sea mist at an hour: rising off the water at dawn, a little all night, burnt off by the day. */
export function seaMistFor(hour: number, daylight: number, twilight: number): number {
  const dawn = hour < 12 ? twilight : 0;
  return Math.min(1, dawn * 0.6 + (1 - daylight) * 0.35);
}

/** How hazy the distance looks: most by day (the air lit up), more in rain. */
export function hazeFor(daylight: number, rain: number): number {
  return Math.min(1, 0.35 + daylight * 0.5 + rain * 0.4);
}

/** How far the camera's gaze travels before it meets the ground (height 0); `fallback` when it looks up or level. */
export function focusReach(cameraHeight: number, gazeDown: number, fallback: number): number {
  return gazeDown < -0.05 && cameraHeight > 0 ? cameraHeight / -gazeDown : fallback;
}
