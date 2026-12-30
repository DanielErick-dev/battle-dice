import type { BowShots, ShotBeats } from "..";
import type { Acting } from "../core/acting";

/** Her shot under way, if the clip she's acting out has one and the bow is in her hand by now. */
export function bowShot(shots: BowShots | undefined, acting: Acting | null): { beats: ShotBeats; at: number } | null {
  const beats = acting ? shots?.[acting.clip as keyof BowShots] : undefined;
  if (!acting || !beats || acting.seconds < beats.takeSeconds || acting.seconds >= beats.lowerSeconds) return null;
  return { beats, at: acting.seconds };
}
