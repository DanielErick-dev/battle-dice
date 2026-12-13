import { describe, expect, it } from "vitest";
import { smashTrap } from "./traps";
import { draftOf, HARM_AHEAD_BOARD, newGame, withPlayer } from "../testing";
import type { GameState } from "../core/state";
import type { TileId } from "./types";

/** HARM_AHEAD_BOARD: traps at 12 and 20, a curse at 15. */
const game = (position: TileId, patch: Partial<GameState> = {}): GameState => ({
  ...withPlayer(newGame(HARM_AHEAD_BOARD, { hero: "hellsDrag", rival: null }), "hero", { position }),
  hiddenTraps: [],
  ...patch,
});

describe("smashTrap", () => {
  it("makes the tile harmless for good: no longer hidden nor pinned", () => {
    const draft = draftOf(game(1, { hiddenTraps: [33], pinnedTraps: [33, 12] }));
    smashTrap(draft, 33);
    expect(draft).toMatchObject({ hiddenTraps: [], pinnedTraps: [12], destroyedTraps: [33] });
  });

  it("lists a tile smashed twice only once", () => {
    const draft = draftOf(game(1, { destroyedTraps: [12] }));
    smashTrap(draft, 12);
    expect(draft.destroyedTraps).toEqual([12]);
  });
});
