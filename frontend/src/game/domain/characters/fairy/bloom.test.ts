import { describe, expect, it } from "vitest";
import { bloom, ENCHANT_TILES } from "./bloom";
import { draftOf, newGame, withPlayer } from "../../testing";
import type { BoardDefinition } from "../../board/board";
import type { GameState } from "../../core/state";
import type { TileId } from "../../board/types";

/** Traps at 12, 20, 24 and 28, a curse at 15, a lost turn at 18 and an extra turn at 30 on a 40-tile path. */
const BOARD: BoardDefinition = {
  size: 40,
  effects: {
    12: { kind: "trap", to: 8 },
    15: { kind: "curse", curse: "drain" },
    18: { kind: "skipTurn" },
    20: { kind: "trap", to: 16 },
    24: { kind: "trap", to: 21 },
    28: { kind: "trap", to: 26 },
    30: { kind: "extraTurn" },
  },
};

const game = (position: TileId): GameState => ({
  ...withPlayer(newGame(BOARD, { fairy: "fairyBloom", rival: null }), "fairy", { position }),
  hiddenTraps: [],
});

function bloomed(state: GameState) {
  const draft = draftOf(state);
  bloom(draft, "fairy");
  return draft;
}
const snowed = (state: GameState) => bloomed(state).enchantedTiles.map(({ tile }) => tile);

describe("bloom", () => {
  it(`enchants the next ${ENCHANT_TILES} traps and curses ahead, for good`, () => {
    const draft = bloomed(game(5));
    expect(draft.enchantedTiles).toEqual([
      { tile: 12, owner: "fairy" },
      { tile: 15, owner: "fairy" },
      { tile: 20, owner: "fairy" },
    ]);
    expect(draft.events).toEqual([{ type: "tilesEnchanted", playerId: "fairy", tiles: [12, 15, 20] }]);
    expect(draft.winter).toBeNull();
  });

  it("enchants a hidden trap, which disappears, and frees a pinned one", () => {
    const draft = bloomed({ ...game(5), hiddenTraps: [9], pinnedTraps: [12] });
    expect(draft.enchantedTiles.map(({ tile }) => tile)).toEqual([9, 12, 15]);
    expect(draft.hiddenTraps).toEqual([]);
    expect(draft.pinnedTraps).toEqual([]);
  });

  it("passes over harm already smashed, already enchanted or burning", () => {
    const state = {
      ...game(5),
      destroyedTraps: [12],
      enchantedTiles: [{ tile: 15, owner: "rival" }],
      blackFlames: [{ tile: 20, owner: "rival", turnsLeft: 2, burnsLeft: 2 }],
      scarletFlames: [{ tile: 24, owner: "rival", turnsLeft: 2 }],
    };
    expect(snowed(state)).toEqual([15, 28]);
  });

  it("only looks ahead of the fairy", () => {
    expect(snowed(game(21))).toEqual([24, 28]);
  });

  it("begins Eternal Winter once no harm is left ahead", () => {
    const draft = bloomed(game(19));
    expect(draft.winter).toEqual({ owner: "fairy", frontier: 1, iced: [] });
    expect(draft.events).toContainEqual({ type: "winterBegan", playerId: "fairy" });
  });

  it("begins Eternal Winter even with nothing left to enchant, at the finish too", () => {
    const draft = bloomed(game(40));
    expect(draft.events).toEqual([
      { type: "tilesEnchanted", playerId: "fairy", tiles: [] },
      { type: "winterBegan", playerId: "fairy" },
    ]);
  });

  it("never begins a second winter", () => {
    const winter = { owner: "rival", frontier: 6, iced: [] };
    expect(bloomed({ ...game(19), winter }).winter).toBe(winter);
  });
});
