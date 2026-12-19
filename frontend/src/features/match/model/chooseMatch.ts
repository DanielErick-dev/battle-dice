import type { CharacterId } from "@/features/characters";
import { loadSavedMatch, sameSetup, type MatchSetup } from "@/features/shared/savedMatch";
import { openSeats } from "@/features/unlocks/unlocks";
import type { MatchRecording } from "@/game/application/replayGameClient";

export interface AskedSetup extends MatchSetup {
  characters: readonly [CharacterId, ...CharacterId[]];
}

/** The match to open: the saved one with the cast it has, or a new deal without locked characters. */
export function chooseMatch(
  asked: AskedSetup,
  resume: boolean,
  level: number | null,
): { setup: AskedSetup; saved: MatchRecording | null } {
  const found = resume ? loadSavedMatch() : null;
  if (found && sameSetup(found.setup, asked)) return { setup: asked, saved: found.recording };
  return { setup: { ...asked, characters: openSeats(asked.characters, level) }, saved: null };
}
