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

/** How long a butterfly rests on a lotus, and how long it takes over to the next. */
const RESTS = 2.6;
const FLIES = 1.9;

/** A butterfly at time `t`: the lotuses it's between (as counted off by itself), how far across, and how wildly it beats its wings. */
export function flitAt(t: number, index: number): { stop: number; across: number; beating: number } {
  const lived = t + index * 1.37;
  const stop = Math.floor(lived / (RESTS + FLIES));
  const flown = (lived % (RESTS + FLIES)) - RESTS;
  const across = flown <= 0 ? 0 : smoothstep(flown / FLIES);
  return { stop, across, beating: Math.min(1, Math.max(0, Math.sin(Math.PI * across) * 3)) };
}
