import { describe, expect, it } from "vitest";
import { placeVoid } from "./place";
import { VOID_DOUBLE_ENERGY } from "./void";
import { FLAME_HITS, FLAME_TURNS } from "../kage/flames";
import { getTile } from "../../board/board";
import { playerIn } from "../../core/draft";
import { draftOf, expectRuleError, newGame, withPlayer } from "../../testing";
import type { BoardDefinition } from "../../board/board";
import type { VoidItem } from "./types";
import type { GameState } from "../../core/state";

/** Hell's portal at 10 (its track 41–58), heaven's at 30 (its track 59–76). */
const BOARD: BoardDefinition = {
  size: 40,
  effects: {
    10: { kind: "portal", to: 20, realm: "infernal" },
    30: { kind: "portal", to: 35, realm: "celestial" },
  },
};
const HELL_FIRST = 41;
const HEAVEN_FIRST = 59;
const FINISH = 40;

const holding = (hold: VoidItem[], energy = 5): GameState =>
  withPlayer(newGame(BOARD, { zarek: "theVoid", rival: null }), "zarek", { zarek: { hold, idle: 0 }, energy });

function place(state: GameState, choice: Parameters<typeof placeVoid>[2]) {
  const draft = draftOf(state);
  const board = placeVoid(draft, "zarek", choice);
  return { draft, board, zarek: playerIn(draft, "zarek") };
}

describe("placeVoid with a spell", () => {
  it("sets it on a free tile as Zarek's own, out of the Void", () => {
    const state = holding([{ kind: "flame" }, { kind: "snow" }]);
    const { draft, board, zarek } = place(state, { index: 0, tile: 15 });
    expect(draft.blackFlames).toEqual([{ tile: 15, owner: "zarek", turnsLeft: FLAME_TURNS, burnsLeft: FLAME_HITS }]);
    expect(zarek.zarek.hold).toEqual([{ kind: "snow" }]);
    expect(board).toBe(state.board);
    expect(draft.events).toEqual([{ type: "voidCast", playerId: "zarek", tile: 15, item: { kind: "flame" } }]);
  });

  it("sets snow, seals and apparitions in their own lists", () => {
    const state = holding([{ kind: "snow" }, { kind: "seal", seal: "ash" }, { kind: "specter", specter: "eclipse" }]);
    const draft = draftOf(state);
    placeVoid(draft, "zarek", { index: 2, tile: 17 });
    placeVoid(draft, "zarek", { index: 1, tile: 16 });
    placeVoid(draft, "zarek", { index: 0, tile: 15 });
    expect(draft.enchantedTiles).toEqual([{ tile: 15, owner: "zarek" }]);
    expect(draft.seals).toEqual([{ tile: 16, kind: "ash", owner: "zarek" }]);
    expect(draft.specters).toEqual([{ tile: 17, kind: "eclipse", owner: "zarek" }]);
    expect(playerIn(draft, "zarek").zarek.hold).toEqual([]);
  });

  it("may land in hell", () => {
    expect(place(holding([{ kind: "flame" }]), { index: 0, tile: HELL_FIRST + 2 }).draft.blackFlames).toHaveLength(1);
  });

  it("refuses the start, the finish, heaven and a tile already under a spell", () => {
    const covered = { ...holding([{ kind: "flame" }]), enchantedTiles: [{ tile: 15, owner: "rival" }] };
    for (const tile of [1, FINISH, HEAVEN_FIRST, 15]) {
      expectRuleError(() => place(covered, { index: 0, tile }), "INVALID_VOID");
    }
  });

  it("can't be doubled", () => {
    expectRuleError(() => place(holding([{ kind: "flame" }]), { index: 0, tile: 15, doubled: true }), "INVALID_VOID");
  });
});

describe("placeVoid with a harm", () => {
  it("opens a rift: a new tile linked in right after the chosen one", () => {
    const state = holding([{ kind: "trap", back: 3 }]);
    const { draft, board, zarek } = place(state, { index: 0, tile: 15 });
    const riftId = state.board.tiles.length + 1;
    const rift = getTile(board, riftId);
    expect(rift).toMatchObject({ role: "rift", previous: 15, next: 16, effect: { kind: "trap", to: 13 } });
    expect(getTile(board, 15).next).toBe(riftId);
    expect(getTile(board, 16).previous).toBe(riftId);
    expect(zarek.zarek.hold).toEqual([]);
    expect(draft.events).toEqual([{ type: "riftOpened", playerId: "zarek", rift }]);
  });

  it(`doubled for ${VOID_DOUBLE_ENERGY} energy, the rift throws twice as far`, () => {
    const { board, zarek } = place(holding([{ kind: "trap", back: 3 }], 5), { index: 0, tile: 15, doubled: true });
    const rift = getTile(board, board.tiles.length);
    expect(rift).toMatchObject({ rift: { doubled: true, back: 6 }, effect: { kind: "trap", to: 10 } });
    expect(zarek.energy).toBe(5 - VOID_DOUBLE_ENERGY);
  });

  it("can't be doubled without the energy, and stays in the Void", () => {
    const state = holding([{ kind: "skipTurn" }], VOID_DOUBLE_ENERGY - 1);
    expectRuleError(() => place(state, { index: 0, tile: 15, doubled: true }), "NOT_ENOUGH_ENERGY");
  });

  it("may open right after the start, never after the finish", () => {
    const state = holding([{ kind: "skipTurn" }]);
    expect(getTile(place(state, { index: 0, tile: 1 }).board, 1).next).toBe(state.board.tiles.length + 1);
    expectRuleError(() => place(holding([{ kind: "skipTurn" }]), { index: 0, tile: FINISH }), "INVALID_VOID");
  });

  it("marks a hell tile instead, the track having no room for a new one", () => {
    const state = holding([{ kind: "curse", curse: "drain" }]);
    const { draft, board } = place(state, { index: 0, tile: HELL_FIRST + 2, doubled: true });
    expect(board).toBe(state.board);
    expect(draft.voidScars).toEqual([
      { tile: HELL_FIRST + 2, owner: "zarek", harm: { kind: "curse", curse: "drain" }, doubled: true },
    ]);
  });

  it("can't mark a hell tile already marked, nor open in heaven", () => {
    const scar = { tile: HELL_FIRST + 2, owner: "zarek", harm: { kind: "skipTurn" as const }, doubled: false };
    const marked = { ...holding([{ kind: "skipTurn" }]), voidScars: [scar] };
    expectRuleError(() => place(marked, { index: 0, tile: HELL_FIRST + 2 }), "INVALID_VOID");
    expectRuleError(() => place(marked, { index: 0, tile: HEAVEN_FIRST }), "INVALID_VOID");
  });
});

describe("placeVoid refuses", () => {
  it("an empty slot and anyone but Zarek", () => {
    expectRuleError(() => place(holding([{ kind: "flame" }]), { index: 1, tile: 15 }), "INVALID_VOID");
    const impostor = withPlayer(holding([{ kind: "flame" }]), "zarek", { ability: "doubleCast" });
    expectRuleError(() => place(impostor, { index: 0, tile: 15 }), "INVALID_VOID");
  });
});
