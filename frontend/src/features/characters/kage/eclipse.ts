/** The Eternal Eclipse's beats, in seconds since she calls it: a red moon climbs, is swallowed, and burns on, black. */
import { easeOutCubic, ramp, smoothstep } from "../shared/easing";

const CLIMB = { from: 0.15, seconds: 1.1 };
const SWALLOW = { from: 0.85, seconds: 1.15 };
/** The moment it closes: the last bead of light, then the corona. */
export const TOTALITY = SWALLOW.from + SWALLOW.seconds;
const SETTLE = { from: 3.5, seconds: 1.3 };

/** How far up its climb it is. */
export const climbAt = (t: number): number => easeOutCubic(ramp(t, CLIMB.from, CLIMB.seconds));
/** How much of the moon the shadow has covered. */
export const swallowedAt = (t: number): number => smoothstep(ramp(t, SWALLOW.from, SWALLOW.seconds));
/** From the great one that fills the sky (0) to the small one that keeps watch over her (1). */
export const settledAt = (t: number): number => smoothstep(ramp(t, SETTLE.from, SETTLE.seconds));
/** The flash as it closes. */
export const flashAt = (t: number): number => Math.exp(-(((t - TOTALITY) / 0.13) ** 2));

/** How dark the world gets: with the shadow, and back once the eclipse has settled. */
export function duskAt(t: number): number {
  return 0.62 * swallowedAt(t) * (1 - settledAt(t));
}

/** Radians its marks have turned: whirled up at totality, then an endless slow drift. */
export function whirlAt(t: number): number {
  const since = Math.max(0, t - TOTALITY);
  return since * 0.35 + 5 * (1 - Math.exp(-since * 1.8));
}
