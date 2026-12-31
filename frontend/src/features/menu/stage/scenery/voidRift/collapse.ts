import { clamp01, easeOutBack } from "@/features/characters/shared/easing";
import { noise } from "@/features/characters/shared/hash";

/** The void opens this far into his entrance. */
export const TORN_AT = 0.5;
const OPEN_SECONDS = 1.1;
/** How far the rocks are dragged towards the hole as it opens (a share of their way out), and how fast they drift back. */
const DRAG = 0.22;
const RELEASE = 0.7;
/** An arc between two rocks: once in this many seconds each, for this long. */
const ARC_EVERY = 2.6;
const ARC_SECONDS = 0.28;

/** How wide open the hole is, 0 to 1 and a little over as it bursts. */
export function openedAt(since: number | null): number {
  return since === null ? 0 : easeOutBack(clamp01(since / OPEN_SECONDS));
}

/** How fiercely it burns above its usual light: a flare as it opens. */
export function surgeAt(since: number | null): number {
  return since === null ? 0 : clamp01(since / 0.4) * Math.exp(-since * 0.8);
}

/** How far the rocks are drawn in towards the hole. */
export function draggedAt(since: number | null): number {
  return since === null ? 0 : DRAG * clamp01(since / 0.6) * Math.exp(-Math.max(0, since - 0.6) * RELEASE);
}

/** Arc `index` at time `t`: how bright (0 most of the time), and which strike this is, for its path. */
export function arcAt(t: number, index: number): { lit: number; strike: number } {
  const lived = t / ARC_EVERY + noise(index * 3.7);
  const strike = Math.floor(lived);
  const into = (lived - strike) * ARC_EVERY;
  return { strike, lit: into > ARC_SECONDS ? 0 : (1 - into / ARC_SECONDS) * (0.6 + 0.4 * Math.sin(into * 90)) };
}
