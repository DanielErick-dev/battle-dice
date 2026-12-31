/** The Susanoo's sword: two crossing cuts, then a crescent let go ahead of her. Seconds since the first cut. */
import { easeOutCubic, ramp } from "../shared/easing";

export interface Cut {
  from: number;
  /** Leans the cut's plane, and which way it sweeps (1 from her right, -1 from her left). */
  lean: number;
  way: 1 | -1;
}

export const CUTS: readonly Cut[] = [
  { from: 0, lean: 0.42, way: 1 },
  { from: 0.3, lean: -0.5, way: -1 },
];
export const WAVE = { from: 0.55, seconds: 0.75, reach: 9 };
const SWEEP_SECONDS = 0.26;
const FADE_SECONDS = 0.35;
/** The blade's way round, in radians either side of straight ahead. */
const HALF_TURN = 2.2;
export const SLASH_SECONDS = WAVE.from + WAVE.seconds;

/** The blade's angle `t` seconds into its own cut (0 straight ahead). */
export const bladeAt = (t: number): number => -HALF_TURN + 2 * HALF_TURN * easeOutCubic(ramp(t, 0, SWEEP_SECONDS));

/** How bright a cut still burns `t` seconds in; none before it starts. */
export const burnAt = (t: number): number => (t < 0 ? 0 : 1 - ramp(t, SWEEP_SECONDS * 0.7, FADE_SECONDS));

/** The crescent let go: how far ahead of her it is, and what is left of it. */
export function waveAt(t: number): { ahead: number; left: number } {
  const through = ramp(t, WAVE.from, WAVE.seconds);
  return { ahead: WAVE.reach * through, left: t < WAVE.from ? 0 : 1 - through ** 2 };
}

/** How much higher the black fires stand `t` seconds after her breeze reaches them. */
export function swellAt(t: number): number {
  return t < 0 ? 0 : easeOutCubic(ramp(t, 0, 0.35)) * (1 - ramp(t, 0.7, 1.3)) ** 2;
}
