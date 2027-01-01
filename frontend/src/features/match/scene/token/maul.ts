/** Taken by Morwen's wolf: thrown onto their face, dragged off by the ankle, then slowly back on their feet. */
import type { CharacterClip } from "@/features/characters";
import { BEAST_MS, LET_GO_SECONDS } from "@/features/characters/morwen/beastTiming";

export interface MaulSignal {
  /** The bite's own id: a new one starts it over. */
  id: number;
}

export interface Maul {
  id: number;
  stage: "caught" | "down" | "rising" | "over";
  since: number;
  /** When they were last seen moving. */
  movedAt: number;
}

const LUNGE_SECONDS = BEAST_MS.lunge / 1000;
/** Hitting the ground, before the wolf has them on the move. */
const FALL_SECONDS = 0.32;

/** Steps the mauling by the clock; `moving`: being dragged this frame; `riseSeconds`: how long their get-up clip is. */
export function stepMaul(
  maul: Maul | null,
  signal: MaulSignal | null,
  moving: boolean,
  now: number,
  riseSeconds: number,
): Maul | null {
  if (signal && signal.id !== maul?.id) maul = { id: signal.id, stage: "caught", since: now, movedAt: now };
  // The act was replaced while they were still down: they get up all the same.
  else if (!signal && maul && (maul.stage === "caught" || maul.stage === "over")) maul = null;
  if (!maul) return null;

  if (moving) maul = { ...maul, movedAt: now };
  // The playback's timers can run ahead of the scene's clock: nobody is dragged standing.
  if (maul.stage === "caught" && (moving || now - maul.since >= LUNGE_SECONDS))
    return { ...maul, stage: "down", since: now, movedAt: now };
  if (maul.stage === "down" && now - Math.max(maul.movedAt, maul.since + FALL_SECONDS) >= LET_GO_SECONDS)
    return { ...maul, stage: "rising", since: now };
  // Sent on its way again (a skip): no walking off on hands and knees.
  if (maul.stage === "rising" && (moving || now - maul.since >= riseSeconds)) return { ...maul, stage: "over" };
  return maul;
}

export function isDown(maul: Maul | null): boolean {
  return maul?.stage === "down" || maul?.stage === "rising";
}

/** What they play meanwhile; `otherwise` once they are back on their feet. */
export function mauledClip(maul: Maul, otherwise: CharacterClip): CharacterClip {
  if (maul.stage === "over") return otherwise;
  return ({ caught: "idle", down: "dragged", rising: "getUp" } as const)[maul.stage];
}
