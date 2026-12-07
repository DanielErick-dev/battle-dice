import type { TileEffectKind } from "../../../model/matchView";

/** Effects that make the lamps stutter: the Void, the dead, hell's grip, curses and the machine's pulse. */
export const DARK_EFFECTS: ReadonlySet<TileEffectKind> = new Set([
  "voidSwallowed",
  "riftOpened",
  "voidCast",
  "voidSeized",
  "voidEchoed",
  "specter",
  "fallen",
  "dragged",
  "trapCurse",
  "graveyardOpened",
  "emp",
  "corrupted",
  "memoryOverload",
]);

/** How long the lamps stutter, and how many times a second they may cut out. */
export const FLICKER_SECONDS = 1.8;
const CUTS_PER_SECOND = 13;
/** Below this share of a cut's random draw the lamp drops almost dark; the rest it just wavers. */
const DARK_SHARE = 0.45;

function draw(step: number): number {
  const s = Math.sin(step * 91.7 + 3.1) * 43758.5453;
  return s - Math.floor(s);
}

/** The lamps' share of their light `seconds` into a stutter: cutting out and back, steadying towards the end. */
export function flickerAt(seconds: number): number {
  if (seconds < 0 || seconds >= FLICKER_SECONDS) return 1;
  const chance = draw(Math.floor(seconds * CUTS_PER_SECOND));
  const cut = chance < DARK_SHARE ? 0.06 : 0.55 + 0.45 * chance;
  // The last stretch steadies back to full.
  const settle = Math.min(1, Math.max(0, (seconds - FLICKER_SECONDS * 0.7) / (FLICKER_SECONDS * 0.3)));
  return cut + (1 - cut) * settle;
}
