import { clamp01, easeOutCubic, smoothstep } from "@/features/characters/shared/easing";
import { scribe } from "@/features/characters/sheets/scribe";

const { writeSeconds, writtenSeconds, raiseSeconds } = scribe.introSeals;

/** He sets pen to page here: what the scenery's clock counts from. */
export const PEN_AT = writeSeconds;
/** How long he writes. */
export const WRITING_SECONDS = writtenSeconds - writeSeconds;
/** How long after the pen touches the page he throws his arms up. */
export const RAISED_AFTER = raiseSeconds - writeSeconds;
/** Each contract takes this share of the writing, the last ending with it. */
const EACH = 0.45;

/** How much of everything he has written so far, 0 to 1. */
export function writtenAt(since: number | null): number {
  return since === null ? 0 : clamp01(since / WRITING_SECONDS);
}

/** How far a contract has dropped open, 0 to 1, just ahead of its first line. */
export function unrolledAt(since: number | null, turn: number): number {
  if (since === null) return 0;
  return easeOutCubic(clamp01((since - turn * (1 - EACH) * WRITING_SECONDS) / 0.8));
}

/** How much of a contract is written, top to bottom, 0 to 1. */
export function linesAt(since: number | null, turn: number): number {
  return clamp01((writtenAt(since) - turn * (1 - EACH)) / EACH);
}

/** How fiercely it all burns: nothing until his arms go up, then a blaze settling to a slow glow. */
export function burningAt(since: number | null): number {
  const raised = (since ?? 0) - RAISED_AFTER;
  if (raised < 0) return 0;
  const lit = smoothstep(clamp01(raised / 0.3));
  return lit * (0.25 + 0.75 * Math.exp(-raised * 0.55));
}
