/** How the fire takes his stage, `since` seconds after he snaps his fingers (null before it). */
import { clamp01, smoothstep } from "@/features/characters/shared/easing";

/** How high the wall of flame stands, as a share of its full height: a roar, then a low steady burn. */
export function wallAt(since: number | null): number {
  if (since === null) return 0;
  return smoothstep(clamp01(since / 0.45)) * (0.42 + 0.58 * Math.exp(-Math.max(0, since - 0.6) * 0.75));
}

/** Seconds the fire takes to climb a tree from its roots to its last blossom. */
export const CLIMB_SECONDS = 1.7;

/** How far up a tree the fire's front has got: 0 at its roots, 1 at the top, and on past it. */
export function climbedAt(since: number | null): number {
  return since === null ? -1 : since / CLIMB_SECONDS;
}

/** How big ember butterfly `lag` (0 to 1, when it hatches) is: out of the burning petals, one after another. */
export function hatchedAt(since: number | null, lag: number): number {
  return since === null ? 0 : smoothstep(clamp01((since - 0.3 - lag * 1.8) / 0.6));
}
