import { describe, expect, it } from "vitest";
import { CHARACTER_IDS, CHARACTERS, rosterOf } from "@/features/characters";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import { BOARD_PRESETS } from "@/features/shared/presets/boards";
import { botMove } from "@/game/domain/bots/simpleBot";
import { applyCommand, createGame, currentPlayer } from "@/game/domain/core/engine";
import { promptedPlayer } from "@/game/domain/core/prompt";
import { createInitialView } from "../matchView";
import { updateSteps } from "./index";

const PLAYABLE = CHARACTER_IDS.filter((id) => CHARACTERS[id].playable);
const MOST_MOVES = 1500;

/** A whole match between bots, each update played on the view as the screen would. */
function playOut(seed: number) {
  const cast = [0, 1, 2, 3].map((seat) => PLAYABLE[(seed * 4 + seat) % PLAYABLE.length]!);
  const board = BOARD_PRESETS[seed % BOARD_PRESETS.length]!.definition;
  let state = createGame(board, rosterOf(cast), { seed, chargedAbilities: seed % 2 === 0 });
  let view = createInitialView(state);
  for (let move = 0; move < MOST_MOVES && state.status !== "finished"; move++) {
    const command = botMove(state, promptedPlayer(state) ?? currentPlayer(state).id);
    if (!command) break;
    const { events, state: next } = applyCommand(state, command);
    view = updateSteps(events, next, DEFAULT_TIMINGS).reduce((seen, step) => step.apply(seen), view);
    state = next;
    const { slash, entranced, conjuring } = view.fx;
    expect({ slash, entranced, clip: conjuring?.clip ?? null }).toEqual({ slash: null, entranced: null, clip: null });
  }
  return { state, view };
}

describe("matches between bots, on screen", () => {
  it.each(Array.from({ length: PLAYABLE.length }, (_, seed) => seed))("match %i ends as the rules say", (seed) => {
    const { state, view } = playOut(seed);
    expect(state.status).toBe("finished");
    expect(view.players).toEqual(state.players);
    expect(view.winnerId).toBe(state.winnerId);
  });
});
