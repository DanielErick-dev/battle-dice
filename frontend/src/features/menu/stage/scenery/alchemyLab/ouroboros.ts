import { clamp01, easeOutQuad, smoothstepBetween } from "@/features/characters/shared/easing";
import { BREW_Y, CAULDRON, RING } from "./layout";

const TAU = Math.PI * 2;
/** Length of its climb out of the brew, straight up to the ring's right side. */
const CLIMB = RING.y - BREW_Y;
const LAP = TAU * RING.radius;
/** From snout to tail: a little over a lap, so the tip lies in its jaws. */
export const SERPENT_LENGTH = LAP * 0.985;
const RISE_SECONDS = 4.2;
/** How fast it goes on turning once it has its tail (stage units a second). */
const TURNING = 0.2;

/** How far along its way the snout is, `since` the vial was poured. */
export function snoutAt(since: number | null): number {
  if (since === null) return -0.1;
  return -0.1 + (CLIMB + LAP + 0.1) * easeOutQuad(clamp01(since / RISE_SECONDS)) + TURNING * since;
}

/** The point `along` its way: up out of the cauldron, then round and round the ring; `t` makes it writhe. */
export function wayAt(along: number, t: number): [x: number, y: number, z: number] {
  if (along < CLIMB) {
    const up = Math.max(0, along / CLIMB);
    const writhe = Math.sin(up * 9 - t * 2.4) * 0.07 * Math.sin(up * Math.PI);
    return [CAULDRON.x + writhe, BREW_Y + up * CLIMB, CAULDRON.z + (RING.z - CAULDRON.z) * smoothstepBetween(0, 1, up)];
  }
  const angle = (along - CLIMB) / RING.radius;
  // Whole waves in a lap, so head and tail still meet.
  const swell = 1 + 0.018 * Math.sin(angle * 5 - t * 1.4) * Math.min(1, angle);
  const out = RING.radius * swell;
  return [
    RING.x + Math.cos(angle) * out,
    RING.y + Math.sin(angle) * out,
    RING.z + 0.03 * Math.sin(angle * 3 + t) * Math.min(1, angle),
  ];
}

/** How thick it is a `share` of the way from head to tail. */
export function girthAt(share: number): number {
  const neck = 0.72 + 0.28 * smoothstepBetween(0, 0.18, share);
  return 0.058 * neck * (1 - 0.88 * smoothstepBetween(0.35, 1, share));
}
