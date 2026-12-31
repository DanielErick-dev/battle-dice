import { clamp01, easeOutBack, smoothstepBetween } from "@/features/characters/shared/easing";
import { noise } from "@/features/characters/shared/hash";
import { DOWN, UP } from "./layout";

/** How awake the ground stays once his arms are down. */
const RESTLESS = 0.22;
/** Crows burst off the tree one after another as his arms go up, and are back on it after a flight this long. */
const STARTLE = 0.07;
const FLIGHT_SECONDS = 8.5;

/** How far the dead have been called, 0 to 1: up with his arms, sinking to a murmur after them. `since` they began to rise. */
export function callAt(since: number | null): number {
  if (since === null) return 0;
  return smoothstepBetween(0, UP, since) * (1 - (1 - RESTLESS) * smoothstepBetween(DOWN, DOWN + 2.5, since));
}

/** A headstone pushed up out of the earth: how much of it still lies under, and how hard it shudders. */
export function heavedAt(since: number | null, index: number): { sunk: number; shudder: number } {
  const through = clamp01(((since ?? -1) - index * 0.13) / 0.8);
  return { sunk: 1 - easeOutBack(through), shudder: through > 0 && through < 1 ? 1 - through : 0 };
}

/** How far through its flight a crow is, null while it sits. */
export function flightAt(since: number | null, index: number): number | null {
  const through = ((since ?? -1) - UP * 0.6 - index * STARTLE) / FLIGHT_SECONDS;
  return through <= 0 || through >= 1 ? null : through;
}

/** How many souls come out of the graves, and how long one's round lasts: out, about him, and off past the moon. */
export const SOULS = 6;
const SOUL_SECONDS = 6.5;

/** Where a soul is, `behind` seconds back along its way, and how brightly it burns there; null while it lies in its grave. */
export function soulAt(
  since: number | null,
  index: number,
  behind = 0,
): { x: number; y: number; z: number; lit: number } | null {
  const lived = (since ?? -1) - index * 0.42 - behind;
  if (lived <= 0) return null;
  const round = Math.floor(lived / SOUL_SECONDS);
  const through = (lived / SOUL_SECONDS) % 1;
  const seed = index * 7 + round * 3;
  const angle = noise(seed) * Math.PI * 2 + through * Math.PI * (index % 2 ? -3 : 3);
  // Wide of him as it leaves the earth, drawn in towards the moon's light above.
  const out = 1.15 - 0.55 * through;
  return {
    x: Math.cos(angle) * out + Math.sin(lived * 2.1 + seed) * 0.05,
    y: 0.02 + 2.45 * through ** 1.35 + Math.sin(lived * 2.7 + index) * 0.05,
    z: Math.sin(angle) * out * 0.8 - 0.35,
    lit: smoothstepBetween(0, 0.12, through) * (1 - smoothstepBetween(0.72, 1, through)),
  };
}
