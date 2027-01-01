import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { CHARACTER_IDS, CHARACTERS, rosterOf } from "@/features/characters";
import { POWER_TOURNAMENT_BOARD } from "@/game/domain/board/presets";
import { botMove } from "@/game/domain/bots/simpleBot";
import { applyCommand, createGame, currentPlayer } from "@/game/domain/core/engine";
import { promptedPlayer } from "@/game/domain/core/prompt";
import { RULES_VERSION } from "@/game/domain/core/rulesVersion";

const PLAYABLE = CHARACTER_IDS.filter((id) => CHARACTERS[id].playable);

/** Every character in matches of four between bots, and what is left of each at the end. */
function fingerprint(): string {
  const hash = createHash("sha256");
  for (let seed = 0; seed < PLAYABLE.length; seed++) {
    const cast = [0, 1, 2, 3].map((seat) => PLAYABLE[(seed + seat * 5) % PLAYABLE.length]!);
    let state = createGame(POWER_TOURNAMENT_BOARD, rosterOf(cast), { seed, chargedAbilities: true });
    for (let move = 0; move < 1500 && state.status !== "finished"; move++) {
      const command = botMove(state, promptedPlayer(state) ?? currentPlayer(state).id);
      if (!command) break;
      state = applyCommand(state, command).state;
    }
    hash.update(JSON.stringify(state));
  }
  return hash.digest("hex").slice(0, 16);
}

describe("RULES_VERSION", () => {
  // Failed? If a saved match would now go on differently, bump the version; if only the bots play differently, don't.
  // Either way, write the new fingerprint here.
  it("is bumped with the rules", () => {
    expect({ version: RULES_VERSION, fingerprint: fingerprint() }).toEqual({
      version: 11,
      fingerprint: "e93789ccb2d59bfe",
    });
  });
});
