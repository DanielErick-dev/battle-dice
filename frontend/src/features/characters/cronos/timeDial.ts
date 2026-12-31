import { clamp01, easeOutBack, easeOutCubic, smoothstepBetween } from "../shared/easing";

/** What a dial does to time: speeds it as he conjures it, brings it to a halt, or runs it backwards. */
export type DialMode = "wind" | "halt" | "invert";

/** How long a dial stays, and when the hands of a halted one strike and stand still. */
export const DIAL_SECONDS = 2.7;
export const HALTS_AT = 0.85;
const TURNS = 5;

/** The minute hand's angle, `t` seconds after the dial appeared (radians, clockwise). */
export function handAt(mode: DialMode, t: number): number {
  const full = Math.PI * 2;
  if (mode === "wind") return full * (0.4 * t + 0.9 * t * t);
  if (mode === "invert") return -full * (0.5 * t + 0.35 * t * t);
  return full * TURNS * easeOutCubic(clamp01(t / HALTS_AT));
}

/** How open and how bright the dial is: it snaps out, holds, and fades. */
export function dialAt(t: number): { size: number; bright: number } {
  if (t < 0 || t > DIAL_SECONDS) return { size: 0, bright: 0 };
  return { size: easeOutBack(clamp01(t / 0.4)), bright: 1 - smoothstepBetween(DIAL_SECONDS - 0.7, DIAL_SECONDS, t) };
}

/** The jolt as a halted dial's hands strike: 1 at the instant, gone soon after. */
export function strikeAt(mode: DialMode, t: number): number {
  return mode === "halt" && t >= HALTS_AT ? Math.exp(-(t - HALTS_AT) * 4) : 0;
}
