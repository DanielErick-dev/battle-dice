/** The scene's clock: the playback speed eased in, and a hit stopping time for a few milliseconds (see SceneClock). */

/** How fast the clock eases to a new speed, per second: quick, or a skip's effects lag behind its timers. */
export const RATE_EASE = 20;
/** Time barely crawls through a hit-stop, so it reads as a held frame rather than a stall. */
export const HIT_STOP_RATE = 0.06;
/** Lighter hits only flinch the figure (see impact.ts): stopping the world for them would feel sticky. */
export const MIN_HIT_STOP_STRENGTH = 0.5;

/** Real seconds the world holds still for a hit of `strength` (0 to 1): 55 to 80 ms. */
export function hitStopSeconds(strength: number): number {
  if (strength < MIN_HIT_STOP_STRENGTH) return 0;
  return 0.03 + 0.05 * Math.min(1, strength);
}

/** Time through the frame held before an ability's blow (see heldFrame.ts): all but stopped. */
export const HELD_RATE = 0.02;

export interface TimeWarp {
  rate: number;
  /** Real seconds of hit-stop still to run. */
  stopLeft: number;
}

export function createTimeWarp(): TimeWarp {
  return { rate: 1, stopLeft: 0 };
}

export function hitStop(warp: TimeWarp, strength: number): void {
  warp.stopLeft = Math.max(warp.stopLeft, hitStopSeconds(strength));
}

/** Scene seconds for `real` seconds of wall time, easing the rate towards `target` on the way. */
export function warpDelta(warp: TimeWarp, real: number, target: number): number {
  warp.rate += (target - warp.rate) * (1 - Math.exp(-real * RATE_EASE));
  const stopped = Math.min(real, warp.stopLeft);
  warp.stopLeft -= stopped;
  return (real - stopped + stopped * HIT_STOP_RATE) * warp.rate;
}
