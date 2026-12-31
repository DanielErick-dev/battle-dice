import { describe, expect, it } from "vitest";
import { playerIn } from "../core/draft";
import { draftOf, newGame, playerOf, withPlayer, withPlayers } from "../testing";
import type { BoardDefinition } from "./board";
import { advance, distanceBetween, moveOther } from "./march";

const BOARD: BoardDefinition = { size: 30, effects: { 8: { kind: "extraTurn" }, 15: { kind: "advance", to: 18 } } };
const duo = () => newGame(BOARD, { walker: null, rival: null });

describe("a walk outside the roll", () => {
  it("walks the tiles and resolves where it stops", () => {
    const draft = draftOf(withPlayer(duo(), "walker", { position: 12 }));
    advance(draft, "walker", 3);
    expect(playerIn(draft, "walker").position).toBe(18);
  });

  it("goes nowhere from inside a frog", () => {
    const draft = draftOf(withPlayer(duo(), "walker", { position: 12, swallowed: { beastId: "frog", back: 2 } }));
    expect(advance(draft, "walker", 3)).toEqual([]);
    expect(playerIn(draft, "walker").position).toBe(12);
    expect(draft.events).toEqual([]);
  });

  it("gives an extra turn to whoever is playing, never to someone moved on another's turn", () => {
    const state = withPlayers(duo(), { walker: { position: 5 }, rival: { position: 5 } });
    const own = draftOf(state);
    moveOther(own, "walker", () => advance(own, "walker", 3));
    expect(own.extraTurn).toBe(true);

    const others = draftOf(state);
    moveOther(others, "rival", () => advance(others, "rival", 3));
    expect(playerIn(others, "rival").position).toBe(8);
    expect(others.extraTurn).toBe(false);
  });
});

describe("the distance between two players", () => {
  it("is the same whichever of them is ahead, and nothing on the same tile", () => {
    const state = withPlayers(duo(), { walker: { position: 4 }, rival: { position: 11 } });
    const [walker, rival] = [playerOf(state, "walker"), playerOf(state, "rival")];
    expect(distanceBetween(state.board, walker, rival)).toBe(7);
    expect(distanceBetween(state.board, rival, walker)).toBe(7);
    expect(distanceBetween(state.board, walker, walker)).toBe(0);
  });
});
