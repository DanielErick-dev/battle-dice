import { approach, clamp01 } from "@/features/characters/shared/easing";
import { wave } from "../kit/motion";

/** How hard it blows before the bolt falls, and once it has passed: the calm he keeps. */
const GALE = 1;
const CALM = 0.16;
const LULL_RATE = 0.7;
/** The gong's swing from the thunder, and how long its ringing takes to die. */
const SWING = 0.2;
const RING_FADE = 0.42;
/** Clouds thrown back by the bolt (stage units), and creeping in again. */
const THROWN = 0.55;

/** The wind at `since` seconds after the bolt (null before it), 0 to 1. */
export function windAt(since: number | null): number {
  return since === null ? GALE : approach(GALE, CALM, LULL_RATE, since);
}

/** The gong's swing on its ropes (radians), and how loudly it still rings (0 to 1). */
export function gongAt(t: number, since: number | null): { swing: number; ringing: number } {
  const struck = since === null ? 0 : Math.exp(-since * RING_FADE);
  const wind = windAt(since) * 0.035;
  return {
    swing: wave(t, wind, 1.9) + wave(t, wind * 0.5, 3.1, 1) - SWING * struck * Math.sin((since ?? 0) * 2.6),
    ringing: struck,
  };
}

/** How far the clouds stand back from where they lie. */
export function thrownBack(since: number | null): number {
  if (since === null) return 0;
  return THROWN * clamp01(since / 0.35) * Math.exp(-Math.max(0, since - 0.35) * 0.32);
}

/** Lightning inside a cloud: dark for seconds, then two or three quick flashes; `seed` sets each apart. */
export function flashAt(t: number, seed: number): number {
  const every = 3.2 + ((seed * 1.7) % 2.6);
  const into = (t + seed * 1.31) % every;
  return into > 0.5 ? 0 : (1 - into / 0.5) * Math.max(0, Math.sin(into * 38 + seed)) ** 2;
}
