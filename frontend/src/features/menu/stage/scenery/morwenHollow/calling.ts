/** How her hollow answers her staff, `since` seconds after it strikes the ground (null before it). */
import { clamp01, smoothstep } from "@/features/characters/shared/easing";

/** How far the moon has risen, 0 to 1. */
export function moonAt(since: number | null): number {
  return since === null ? 0 : 1 - (1 - clamp01(since / 2.6)) ** 3;
}

/** How hard the brew boils: over at the strike, then back to a simmer. */
export function boilAt(since: number | null): number {
  return since === null ? 0 : smoothstep(clamp01(since / 0.3)) * Math.exp(-Math.max(0, since - 0.8) * 0.7);
}

/** How far down its thread the spider is: a quick drop, checked with a bounce. */
export function droppedAt(since: number | null): number {
  if (since === null) return 0;
  const fallen = Math.max(0, since - 0.35);
  return 1 - Math.exp(-fallen * 3.2) * Math.cos(fallen * 5.5);
}

const HOWLS_AT = 0.9;
const HOWL_SECONDS = 2.6;

/** The wolf stares, and throws its head back once as the moon clears the ground. */
export function howling(since: number | null): boolean {
  return since !== null && since >= HOWLS_AT && since < HOWLS_AT + HOWL_SECONDS;
}

/** Which snap at a passing moth the frog is on, or null while it waits. */
export function snapAt(now: number): number | null {
  const [every, long] = [6.5, 1.2];
  return now % every < long && now > every ? Math.floor(now / every) : null;
}
