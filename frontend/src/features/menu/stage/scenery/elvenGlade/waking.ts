/** How the glade answers her shot, `since` seconds after the arrow leaves the string (null before it). */
import { clamp01, smoothstep } from "@/features/characters/shared/easing";

export type StagClip = "graze" | "watch" | "bow";

/** When the stag bows to her, once the arrows have come down, and how long its bow lasts. */
const BOWS_AT = 2.3;
const BOW_SECONDS = 3.4;

/** It grazes, looks up at the twang of the string, bows to her, and stands watch from then on. */
export function stagClip(since: number | null): StagClip {
  if (since === null) return "graze";
  return since >= BOWS_AT && since < BOWS_AT + BOW_SECONDS ? "bow" : "watch";
}

/** The light in the tree's sap and in the stag's antlers: a glimmer, a blaze at the shot, then a steady glow. */
export function sapAt(since: number | null): number {
  if (since === null) return 0.22;
  return 0.22 + smoothstep(clamp01(since / 0.7)) * (0.4 + 0.75 * Math.exp(-Math.max(0, since - 0.9) * 0.8));
}

/** How open a flower `reach` (0 to 1) out from her is: a wave of them, as the arrows strike the ground. */
export function bloomAt(since: number | null, reach: number): number {
  if (since === null) return 0;
  const grown = clamp01((since - 0.95 - reach * 0.9) / 0.7);
  // Springs a little past open, then settles.
  return grown === 1 ? 1 : smoothstep(grown) * (1 + 0.28 * Math.sin(grown * Math.PI));
}
