import { clamp01, easeOutBack, smoothstep } from "@/features/characters/shared/easing";

/** Seconds time runs backwards for as he arrives, and how many beats it takes back. */
export const REWIND_SECONDS = 1.7;
export const REWIND_BEATS = 30;
/** Share of a beat the works take to jump on; still for the rest of it, as an escapement holds them. */
const JUMP = 0.22;
const SWING = 0.42;

/** Beats the works stand at `since` seconds after they woke (null before): back in a rush, then on, one a second. */
export function beatAt(since: number | null): number {
  if (since === null) return 0;
  if (since < REWIND_SECONDS) return -REWIND_BEATS * smoothstep(since / REWIND_SECONDS);
  const running = since - REWIND_SECONDS;
  const whole = Math.floor(running);
  return whole - REWIND_BEATS + easeOutBack(clamp01((running - whole) / JUMP));
}

/** The pendulum's angle: at an end of its swing on each beat, hanging still until time runs on. */
export function pendulumAt(since: number | null): number {
  const running = (since ?? 0) - REWIND_SECONDS;
  return running < 0 ? 0 : SWING * clamp01(running / 2) * Math.sin(running * Math.PI + Math.PI / 2);
}

/** Seconds the living things of the works have been through: they lose these as time runs back, then live on. */
const UNLIVED = 6;
export function livedAt(since: number | null): number {
  if (since === null) return 0;
  return since < REWIND_SECONDS ? -UNLIVED * smoothstep(since / REWIND_SECONDS) : since - REWIND_SECONDS - UNLIVED;
}

/** How far through its life a puff of steam is, 0 to 1: one leaves the valve every `every` beats, `offset` later. */
export function puffAt(since: number | null, every: number, offset: number): number | null {
  const running = (since ?? 0) - REWIND_SECONDS - offset;
  return running < 0 ? null : (running % every) / every;
}
