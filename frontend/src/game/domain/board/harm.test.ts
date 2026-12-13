import { describe, expect, it } from "vitest";
import { applyCurse, loseTurns, resolveWard, strike, strikeScar, threatAt, TRAP_DRAIN_ENERGY } from "./harm";
import { HIDDEN_TRAP_PUSH } from "./hiddenTraps";
import { playerIn } from "../core/draft";
import { abilityCycle } from "../abilities/charge";
import { card, cards, draftOf, eventsOfType, newGame, withPlayer } from "../testing";
import type { BoardDefinition } from "./board";
import type { GameState, PlayerId } from "../core/state";
import type { TileId } from "./types";
import type { VoidScar } from "../characters/zarek/types";

/**
 * A draining trap at 12 (back to 8), a plain trap at 14 (back to 9), curses at 20 and 22, a lost turn at 25,
 * two hidden-trap zones (2–6 and 30–40) and two portals into hell (45, then 50), whose track starts at 61.
 */
const BOARD: BoardDefinition = {
  size: 60,
  effects: {
    12: { kind: "trap", to: 8, curse: "drain" },
    14: { kind: "trap", to: 9 },
    20: { kind: "curse", curse: "discard" },
    22: { kind: "curse", curse: "drain" },
    25: { kind: "skipTurn" },
    45: { kind: "portal", to: 48, realm: "infernal" },
    50: { kind: "portal", to: 55, realm: "infernal" },
  },
  trapZones: [
    { from: 2, to: 6, traps: 1 },
    { from: 30, to: 40, traps: 1 },
  ],
};
const HELL_FIRST = 61;

const game = (hiddenTraps: TileId[] = []): GameState => ({
  ...newGame(BOARD, { hero: "doubleCast", rival: null }),
  hiddenTraps,
});
const at = (state: GameState, id: PlayerId) => playerIn(draftOf(state), id);

/** A rift's `doubled` flag on `tile`, as if Zarek had paid to open it there. */
function doubledRift(state: GameState, tile: TileId): GameState {
  const tiles = state.board.tiles.map((candidate) =>
    candidate.id === tile ? { ...candidate, rift: { owner: "rival", doubled: true, after: tile - 1 } } : candidate,
  );
  return { ...state, board: { ...state.board, tiles } };
}

describe("threatAt", () => {
  it("names the trap, curse or hidden trap on a tile, and nothing on a plain one", () => {
    const draft = draftOf(game([33]));
    expect(threatAt(draft, 12)).toBe("trap");
    expect(threatAt(draft, 20)).toBe("curse");
    expect(threatAt(draft, 33)).toBe("hiddenTrap");
    expect(threatAt(draft, 11)).toBeNull();
  });

  it("leaves lost-turn tiles to the landing rules", () => {
    expect(threatAt(draftOf(game()), 25)).toBeNull();
  });

  it("is null for a trap smashed, pinned by Arrow Rain or under the fairy's snow", () => {
    const state = {
      ...game([33]),
      destroyedTraps: [12],
      pinnedTraps: [14, 33],
      enchantedTiles: [{ tile: 20, owner: "rival" }],
    };
    const draft = draftOf(state);
    expect([12, 14, 20, 33].map((tile) => threatAt(draft, tile))).toEqual([null, null, null, null]);
  });
});

describe("loseTurns", () => {
  it("costs one turn on a plain lost-turn tile", () => {
    const draft = draftOf(game());
    loseTurns(draft, "hero", 25);
    expect(playerIn(draft, "hero").skipTurns).toBe(1);
    expect(draft.events).toEqual([{ type: "skipTurnGained", playerId: "hero", tile: 25 }]);
  });

  it("costs two on a doubled rift", () => {
    const draft = draftOf(doubledRift(game(), 25));
    loseTurns(draft, "hero", 25);
    expect(playerIn(draft, "hero").skipTurns).toBe(2);
    expect(draft.events).toEqual([{ type: "skipTurnGained", playerId: "hero", tile: 25, turns: 2 }]);
  });
});

describe("strike", () => {
  it("sends the player back to the trap's destination and drains a cursed trap's energy", () => {
    const draft = draftOf(withPlayer(game(), "hero", { position: 12, energy: 5 }));
    strike(draft, "hero", 12, "trap");
    expect(playerIn(draft, "hero")).toMatchObject({ position: 8, energy: 5 - TRAP_DRAIN_ENERGY });
    expect(draft.events).toEqual([
      { type: "trapTriggered", playerId: "hero", from: 12, to: 8 },
      { type: "trapCursed", playerId: "hero", curse: "drain", card: null, energyLost: TRAP_DRAIN_ENERGY },
    ]);
  });

  it("lets the Arcane Shield stop a trap, curse and all, and spends the shield", () => {
    const draft = draftOf(withPlayer(game(), "hero", { position: 12, energy: 5, shielded: true }));
    strike(draft, "hero", 12, "trap");
    expect(playerIn(draft, "hero")).toMatchObject({ position: 12, energy: 5, shielded: false });
    expect(draft.events).toEqual([{ type: "trapBlocked", playerId: "hero", tile: 12, ward: "shield", hidden: false }]);
  });

  it("lets a curse through the Arcane Shield, which stays up", () => {
    const draft = draftOf(withPlayer(game(), "hero", { position: 22, energy: 5, shielded: true }));
    strike(draft, "hero", 22, "curse");
    expect(playerIn(draft, "hero")).toMatchObject({ position: 22, energy: 5 - TRAP_DRAIN_ENERGY, shielded: true });
  });

  it("curses twice on a doubled rift", () => {
    const draft = draftOf(doubledRift(withPlayer(game(), "hero", { position: 22, energy: 10 }), 22));
    strike(draft, "hero", 22, "curse");
    expect(playerIn(draft, "hero").energy).toBe(10 - 2 * TRAP_DRAIN_ENERGY);
    expect(eventsOfType(draft.events, "trapCursed")).toHaveLength(2);
  });

  it(`springs a hidden trap: ${HIDDEN_TRAP_PUSH} tiles back, and the trap moves elsewhere in its zone`, () => {
    const draft = draftOf(withPlayer(game([33]), "hero", { position: 33 }));
    strike(draft, "hero", 33, "hiddenTrap");
    expect(playerIn(draft, "hero").position).toBe(33 - HIDDEN_TRAP_PUSH);
    expect(draft.events).toEqual([{ type: "hiddenTrapSprung", playerId: "hero", tile: 33, to: 33 - HIDDEN_TRAP_PUSH }]);
    expect(draft.hiddenTraps).toHaveLength(1);
    expect(draft.hiddenTraps[0]).not.toBe(33);
    expect(draft.hiddenTraps[0]).toBeGreaterThanOrEqual(30);
    expect(draft.hiddenTraps[0]).toBeLessThanOrEqual(40);
  });

  it("stops a hidden trap's push at the start tile", () => {
    const draft = draftOf(withPlayer(game([3]), "hero", { position: 3 }));
    strike(draft, "hero", 3, "hiddenTrap");
    expect(playerIn(draft, "hero").position).toBe(1);
  });

  it("moves a hidden trap the Arcane Shield blocked all the same", () => {
    const draft = draftOf(withPlayer(game([33]), "hero", { position: 33, shielded: true }));
    strike(draft, "hero", 33, "hiddenTrap");
    expect(playerIn(draft, "hero")).toMatchObject({ position: 33, shielded: false });
    expect(draft.events).toEqual([{ type: "trapBlocked", playerId: "hero", tile: 33, ward: "shield", hidden: true }]);
    expect(draft.hiddenTraps).not.toContain(33);
  });

  it("stokes Akane's Inner Flame when he falls into a trap", () => {
    const state = { ...newGame(BOARD, { akane: "fireZone", rival: null }), hiddenTraps: [] };
    const draft = draftOf(withPlayer(state, "akane", { position: 14 }));
    strike(draft, "akane", 14, "trap");
    expect(playerIn(draft, "akane").akane.innerFlame).toBe(at(state, "akane").akane.innerFlame + 1);
  });
});

describe("resolveWard", () => {
  const zarekGame = () => {
    const state = { ...newGame(BOARD, { zarek: "theVoid", rival: null }), hiddenTraps: [] };
    return withPlayer(state, "zarek", { position: 14, abilityCharge: abilityCycle("theVoid") });
  };

  it("swallows the harm into the Void when used: the tile is harmless for good and the charge is spent", () => {
    const draft = draftOf(zarekGame());
    resolveWard(draft, "zarek", 14, "trap", true);
    expect(playerIn(draft, "zarek")).toMatchObject({ position: 14, abilityCharge: 0 });
    expect(playerIn(draft, "zarek").zarek.hold).toEqual([{ kind: "trap", back: 5 }]);
    expect(draft.destroyedTraps).toContain(14);
  });

  it("lets the trap strike when refused, the Void staying ready", () => {
    const draft = draftOf(zarekGame());
    resolveWard(draft, "zarek", 14, "trap", false);
    expect(playerIn(draft, "zarek")).toMatchObject({ position: 9, abilityCharge: abilityCycle("theVoid") });
  });

  it("costs the turn when a lost-turn tile is let through", () => {
    const draft = draftOf(withPlayer(zarekGame(), "zarek", { position: 25 }));
    resolveWard(draft, "zarek", 25, "skipTurn", false);
    expect(playerIn(draft, "zarek").skipTurns).toBe(1);
  });
});

describe("strikeScar", () => {
  const scar = (patch: Partial<VoidScar> = {}): VoidScar => ({
    tile: 30,
    owner: "rival",
    harm: { kind: "trap", back: 4 },
    doubled: false,
    ...patch,
  });

  it("never strikes its owner", () => {
    const draft = draftOf(withPlayer(game(), "rival", { position: 30 }));
    strikeScar(draft, "rival", scar());
    expect(playerIn(draft, "rival").position).toBe(30);
    expect(draft.events).toEqual([]);
  });

  it("throws anyone else back, twice as far when doubled", () => {
    const once = draftOf(withPlayer(game(), "hero", { position: 30 }));
    strikeScar(once, "hero", scar());
    expect(playerIn(once, "hero").position).toBe(26);
    expect(once.events).toEqual([{ type: "trapTriggered", playerId: "hero", from: 30, to: 26 }]);

    const twice = draftOf(withPlayer(game(), "hero", { position: 30 }));
    strikeScar(twice, "hero", scar({ doubled: true }));
    expect(playerIn(twice, "hero").position).toBe(22);
  });

  it("pushes a player in hell back out through the portal they came by", () => {
    const entry = { portal: 50, exit: 55 };
    const draft = draftOf(withPlayer(game(), "hero", { position: HELL_FIRST + 1, realmEntry: entry }));
    strikeScar(draft, "hero", scar({ tile: HELL_FIRST + 1 }));
    // 61, then the portal they entered by (50), then 49 and 48.
    expect(playerIn(draft, "hero").position).toBe(48);
  });

  it("is stopped by the Arcane Shield when it's a trap", () => {
    const draft = draftOf(withPlayer(game(), "hero", { position: 30, shielded: true }));
    strikeScar(draft, "hero", scar());
    expect(playerIn(draft, "hero")).toMatchObject({ position: 30, shielded: false });
  });

  it("costs turns and curses through the shield, doubled when paid for", () => {
    const draft = draftOf(withPlayer(game(), "hero", { position: 30, shielded: true, energy: 10 }));
    strikeScar(draft, "hero", scar({ harm: { kind: "skipTurn" }, doubled: true }));
    strikeScar(draft, "hero", scar({ harm: { kind: "curse", curse: "drain" }, doubled: true }));
    expect(playerIn(draft, "hero")).toMatchObject({
      skipTurns: 2,
      energy: 10 - 2 * TRAP_DRAIN_ENERGY,
      shielded: true,
    });
  });
});

describe("applyCurse", () => {
  it("discards a random loose card from the hand", () => {
    const draft = draftOf(withPlayer(game(), "hero", { hand: cards("windStep", "luckyCharm"), discard: [] }));
    applyCurse(draft, "hero", "discard");
    const [cursed] = eventsOfType(draft.events, "trapCursed");
    expect(cursed?.card).not.toBeNull();
    expect(playerIn(draft, "hero").hand).toHaveLength(1);
    expect(playerIn(draft, "hero").discard).toEqual([cursed?.card]);
  });

  it("takes nothing from an empty hand, nor a Sealed Scroll", () => {
    const scroll = { ...card("windStep"), scroll: { owner: "rival", genuine: true } };
    for (const hand of [[], [scroll]]) {
      const draft = draftOf(withPlayer(game(), "hero", { hand }));
      applyCurse(draft, "hero", "discard");
      expect(playerIn(draft, "hero").hand).toEqual(hand);
      expect(draft.events).toEqual([
        { type: "trapCursed", playerId: "hero", curse: "discard", card: null, energyLost: 0 },
      ]);
    }
  });

  it(`drains up to ${TRAP_DRAIN_ENERGY} energy, never below zero`, () => {
    const draft = draftOf(withPlayer(game(), "hero", { energy: 1 }));
    applyCurse(draft, "hero", "drain");
    expect(playerIn(draft, "hero").energy).toBe(0);
    expect(draft.events).toEqual([{ type: "trapCursed", playerId: "hero", curse: "drain", card: null, energyLost: 1 }]);
  });
});
