/** How the shrine turns as her last seal opens, `since` seconds after it (null before). */
import { clamp01, smoothstep } from "@/features/characters/shared/easing";

/** How wide the eye is: shut, a slit of light, then thrown open; it blinks now and then. */
export function lidAt(since: number | null, now: number): number {
  if (since === null) return 0;
  const opened = 0.12 * smoothstep(clamp01(since / 0.25)) + 0.88 * smoothstep(clamp01((since - 0.45) / 0.4));
  const blink = since > 5 ? clamp01(1 - Math.abs((now % 7.3) - 0.14) / 0.14) : 0;
  return opened * (1 - blink);
}

/** How far its marks have turned (radians): whirling as it opens, then a slow drift. */
export function whirlAt(since: number | null): number {
  if (since === null) return 0;
  return since * 0.35 + 11 * (1 - Math.exp(-since * 1.1));
}

/** How high her black fire burns, 0 to 1. */
export function fireAt(since: number | null): number {
  if (since === null) return 0;
  return smoothstep(clamp01((since - 0.5) / 0.9)) * (0.62 + 0.38 * Math.exp(-Math.max(0, since - 1.6) * 0.6));
}

const FLIGHT_SECONDS = 9;

/** How far through its flight crow `index` is, or null while it sits: the seal sets them all off, raggedly. */
export function crowAt(since: number | null, index: number): number | null {
  if (since === null) return null;
  const through = (since - 0.1 - ((index * 0.618) % 1) * 0.7) / (FLIGHT_SECONDS + (index % 3));
  return through > 0 && through < 1 ? through : null;
}
