import { clamp01, easeOutBack, smoothstep } from "@/features/characters/shared/easing";
import { wave } from "../kit/motion";

/** Her wand starts its ring here, seconds into her intro (`introWand` in her sheet), and closes it this much later. */
export const WAND_AT = 0.7;
export const RING_SECONDS = 2.7;
const OPEN_SECONDS = 1.1;

/** How open a lotus is (0 a bud, about 1 in full flower): each opens as the ring her wand draws comes round to it. */
export function openAt(t: number, since: number | null, turn: number): number {
  if (since === null) return 0;
  const opening = clamp01((since - turn * RING_SECONDS) / OPEN_SECONDS);
  return easeOutBack(opening) + opening * wave(t, 0.035, 0.9, turn * 17);
}

/** How far out the great snowflake has frozen, 0 to 1: with the ring, whole as it closes. */
export function frozenAt(since: number | null): number {
  return since === null ? 0 : smoothstep(clamp01(since / RING_SECONDS));
}

/** The flash as the ring closes, dying away. */
export function flashAt(since: number | null): number {
  const after = (since ?? 0) - RING_SECONDS;
  return after < 0 ? 0 : Math.exp(-after * 1.8);
}
