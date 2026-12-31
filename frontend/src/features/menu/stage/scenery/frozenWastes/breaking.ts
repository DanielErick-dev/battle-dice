import { clamp01, easeOutBack, smoothstep } from "@/features/characters/shared/easing";
import { wave } from "../kit/motion";

/** How fast the break runs through the ice, in units a second. */
const BREAK_SPEED = 4.2;
const SPEAR_SECONDS = 0.42;
/** The northern lights answer his roar, just after the blow. */
const ROAR_AFTER = 0.25;

/** How far from his fist the ice has cracked, `since` the blow. */
export function crackedTo(since: number | null): number {
  return since === null ? 0 : since * BREAK_SPEED;
}

/** How much of a spear `away` from the blow is out of the ice, 0 to 1 and a little over as it bursts. */
export function risenAt(since: number | null, away: number): number {
  return since === null ? 0 : easeOutBack(clamp01((since - away / BREAK_SPEED - 0.08) / SPEAR_SECONDS));
}

/** How bright the cracks burn: white-hot at the blow, then a slow breath. */
export function crackLightAt(t: number, since: number | null): number {
  return since === null ? 0 : 0.85 + wave(t, 0.15, 0.9) + 2.2 * Math.exp(-since * 1.6);
}

/** How bright the northern lights hang: a trace before the blow, a blaze with his roar, then steady. */
export function auroraAt(since: number | null): number {
  const roar = (since ?? 0) - ROAR_AFTER;
  if (since === null || roar < 0) return 0.12;
  return 0.12 + 0.55 * smoothstep(clamp01(roar / 0.5)) + 0.55 * smoothstep(clamp01(roar / 0.4)) * Math.exp(-roar * 0.9);
}

/** Length of the wolves' howl, and seconds from one to the next. */
const HOWL_SECONDS = 2.05;
const HOWL_EVERY = 13;

/** Whether a wolf is howling: first `after` seconds from the blow, then again now and then. */
export function howlingAt(since: number | null, after: number): boolean {
  const waited = (since ?? -1) - after;
  return waited >= 0 && waited % HOWL_EVERY < HOWL_SECONDS;
}
