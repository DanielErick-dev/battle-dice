/** A whole day goes by in this many seconds of play; a match starts late in the evening. */
export const DAY_SECONDS = 720;
const START_HOUR = 20.5;

/** Showers: one may start each slot (a seeded share of them do), building up and dying away. */
const RAIN_SLOT = 300;
const RAIN_CHANCE = 0.6;
const RAIN_SECONDS = 90;
const RAIN_RAMP = 15;

/** Shifts set from the F9 meter to look at any hour or weather without waiting for it. */
export const worldOverride = { hours: 0, rain: null as number | null };

/** The hour of the day (0 to 24) after `time` seconds of the match. */
export function hourAt(time: number): number {
  return (((START_HOUR + worldOverride.hours + (time / DAY_SECONDS) * 24) % 24) + 24) % 24;
}

/** How high the sun is, -1 (midnight) to 1 (noon), sunrise at 6 and sunset at 18. */
export function sunHeight(hour: number): number {
  return Math.sin(((hour - 6) / 12) * Math.PI);
}

/** 0 by night, 1 in full day, eased through dawn and dusk. */
export function daylight(hour: number): number {
  return smoothstep(-0.1, 0.4, sunHeight(hour));
}

/** The warm glow of dawn and dusk: strongest with the sun right on the horizon. */
export function twilight(hour: number): number {
  return Math.max(0, 1 - Math.abs(sunHeight(hour) - 0.05) / 0.3);
}

/** How hard it rains at `time`, 0 to 1: the same for everyone at the same moment (no stored state). */
export function rainAt(time: number): number {
  if (worldOverride.rain !== null) return worldOverride.rain;
  const slot = Math.floor(time / RAIN_SLOT);
  // The first slot stays dry: the match opens on a clear evening.
  if (slot === 0 || seeded(slot) > RAIN_CHANCE) return 0;
  const start = seeded(slot + 0.5) * (RAIN_SLOT - RAIN_SECONDS);
  const since = time - slot * RAIN_SLOT - start;
  if (since < 0 || since > RAIN_SECONDS) return 0;
  return Math.min(1, since / RAIN_RAMP, (RAIN_SECONDS - since) / RAIN_RAMP);
}

/** How wet the ground is: soaks up as it rains and dries slowly after. */
export function wetnessAt(time: number): number {
  if (worldOverride.rain !== null) return worldOverride.rain;
  let wet = 0;
  // Samples the last minute: wetness trails the rain, so it lingers once a shower ends.
  for (let back = 0; back <= 60; back += 10) wet = Math.max(wet, rainAt(time - back) * (1 - back / 75));
  return wet;
}

function seeded(n: number): number {
  return (((Math.sin(n * 12.9898) * 43758.5453) % 1) + 1) % 1;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
