/** When a running figure's feet land, for the footstep sound (the same cadence RunDust puffs at). */

/** Seconds between footfalls at a full run; a slower stride spaces them out. */
export const FOOTFALL_SECONDS = 0.26;

/** Counts down to the next footfall; `stride` is 0 standing, about 1 at a full run (see PlayerToken). */
export function stepFootfall(left: number, delta: number, stride: number): { left: number; fell: boolean } {
  // Standing still, the first foot of the next run lands half a step in.
  if (stride <= 0) return { left: FOOTFALL_SECONDS / 2, fell: false };
  const next = left - delta * stride;
  return next <= 0 ? { left: next + FOOTFALL_SECONDS, fell: true } : { left: next, fell: false };
}
