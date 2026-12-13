import { describe, expect, it } from "vitest";
import { seize } from "./seize";
import { VOID_CAPACITY, VOID_SCAR_BACK } from "./void";
import { playerIn } from "../../core/draft";
import { draftOf, expectRuleError, newGame, withPlayer } from "../../testing";
import type { BoardDefinition } from "../../board/board";
import type { VoidItem } from "./types";
import type { GameState } from "../../core/state";
import type { TileId } from "../../board/types";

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

const flame = (tile: TileId, owner = "rival") => ({ tile, owner, turnsLeft: 2, burnsLeft: 2 });
const game = (hold: VoidItem[] = []): GameState =>
  withPlayer(newGame(BOARD, { zarek: "theVoid", rival: null }), "zarek", { zarek: { hold, idle: 3 } });

function seizing(state: GameState, tile: TileId | undefined) {
  const draft = draftOf(state);
  seize(draft, "zarek", tile);
  return { draft, zarek: playerIn(draft, "zarek").zarek };
}

describe("seize", () => {
  it("takes another's black fire into the Void and leaves a purple trap of Zarek's behind", () => {
    const { draft, zarek } = seizing({ ...game([{ kind: "snow" }]), blackFlames: [flame(15)] }, 15);
    expect(draft.blackFlames).toEqual([]);
    expect(zarek).toEqual({ idle: 0, hold: [{ kind: "snow" }, { kind: "flame" }] });
    expect(draft.voidScars).toEqual([
      { tile: 15, owner: "zarek", harm: { kind: "trap", back: VOID_SCAR_BACK }, doubled: false },
    ]);
    expect(draft.events).toEqual([{ type: "voidSeized", playerId: "zarek", tile: 15, item: { kind: "flame" } }]);
  });

  it("takes the fairy's snow, and her winter ice as snow", () => {
    const snowed = seizing({ ...game(), enchantedTiles: [{ tile: 15, owner: "rival" }] }, 15);
    expect(snowed.draft.enchantedTiles).toEqual([]);
    expect(snowed.zarek.hold).toEqual([{ kind: "snow" }]);

    const iced = seizing({ ...game(), winter: { owner: "rival", frontier: 1, iced: [15, 17] } }, 15);
    expect(iced.draft.winter?.iced).toEqual([17]);
    expect(iced.zarek.hold).toEqual([{ kind: "snow" }]);
  });

  it("takes a Scribe's seal, kind and all", () => {
    const { draft, zarek } = seizing({ ...game(), seals: [{ tile: 15, kind: "flesh", owner: "rival" }] }, 15);
    expect(draft.seals).toEqual([]);
    expect(zarek.hold).toEqual([{ kind: "seal", seal: "flesh" }]);
  });

  it("reaches into hell", () => {
    expect(seizing({ ...game(), blackFlames: [flame(HELL_FIRST + 1)] }, HELL_FIRST + 1).zarek.hold).toEqual([
      { kind: "flame" },
    ]);
  });

  it("only takes the other player's spell on a tile shared with one of Zarek's own", () => {
    const state = { ...game(), blackFlames: [flame(15, "zarek")], enchantedTiles: [{ tile: 15, owner: "rival" }] };
    const { draft, zarek } = seizing(state, 15);
    expect(draft.blackFlames).toEqual([flame(15, "zarek")]);
    expect(zarek.hold).toEqual([{ kind: "snow" }]);
  });

  it("leaves the Warden's unseen shadow traps alone", () => {
    const state = { ...game(), specters: [{ tile: 15, kind: "shadow" as const, owner: "rival" }] };
    expectRuleError(() => seizing(state, 15), "INVALID_VOID");
  });

  it("refuses Zarek's own spells, empty tiles, heaven and no tile at all", () => {
    const state = { ...game(), blackFlames: [flame(15, "zarek"), flame(HEAVEN_FIRST)] };
    for (const tile of [15, 16, HEAVEN_FIRST, undefined]) {
      expectRuleError(() => seizing(state, tile), "INVALID_VOID");
    }
  });

  it(`refuses with ${VOID_CAPACITY} things already in the Void`, () => {
    const full = game(Array.from({ length: VOID_CAPACITY }, () => ({ kind: "snow" as const })));
    expectRuleError(() => seizing({ ...full, blackFlames: [flame(15)] }, 15), "VOID_FULL");
  });
});
