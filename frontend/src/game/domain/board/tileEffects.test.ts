import { describe, expect, it } from "vitest";
import { applyTileEffect } from "./tileEffects";
import { BLESSING_ENERGY } from "./realms";
import { BLESSING_TURNS } from "./blessings";
import { linkRift } from "./board";
import { HAND_LIMIT } from "../cards/hand";
import { MAX_ENERGY } from "../core/energy";
import { abilityCycle } from "../abilities/charge";
import { DIVINE_CHAINS_ROUNDS } from "../characters/seraphiel/seraph";
import { openRift } from "../characters/zarek/rifts";
import { playerIn, type Draft } from "../core/draft";
import { card, cards, copies, draftOf, newGame, withPlayer } from "../testing";
import type { BoardDefinition } from "./board";
import type { AbilityId } from "../abilities/ability";
import type { TileEffect, TileId } from "./types";
import type { GameState, Player } from "../core/state";

/** A shortcut portal at 5 (to 9), heaven's portal at 10 (out at 20) and hell's at 15 (out at 25). */
const BOARD: BoardDefinition = {
  size: 60,
  effects: {
    5: { kind: "portal", to: 9 },
    10: { kind: "portal", to: 20, realm: "celestial" },
    15: { kind: "portal", to: 25, realm: "infernal" },
  },
};
/** Heaven's track is laid out first: its portal comes first. */
const HEAVEN_FIRST = 61;
const HELL_FIRST = 79;

const game = (ability: AbilityId | null = "doubleCast", patch: Partial<Player> = {}): GameState =>
  withPlayer(newGame(BOARD, { hero: ability, rival: null }), "hero", patch);

function land(state: GameState, tile: TileId, effect: TileEffect, skipping = false): Draft {
  const draft = draftOf(withPlayer(state, "hero", { position: tile }));
  applyTileEffect(draft, "hero", tile, effect, { skipping });
  return draft;
}
const hero = (draft: Draft) => playerIn(draft, "hero");

describe("portals", () => {
  it("a shortcut portal carries the player to its destination", () => {
    const draft = land(game(), 5, { kind: "portal", to: 9 });
    expect(hero(draft).position).toBe(9);
    expect(draft.events).toEqual([{ type: "portalEntered", playerId: "hero", from: 5, to: 9 }]);
  });

  it("a realm portal opens onto the track's first tile and remembers the way out", () => {
    const draft = land(game(), 15, { kind: "portal", to: 25, realm: "infernal" });
    expect(hero(draft)).toMatchObject({ position: HELL_FIRST, realmEntry: { portal: 15, exit: 25 } });
    expect(draft.events).toEqual([
      { type: "realmEntered", playerId: "hero", realm: "infernal", from: 15, to: HELL_FIRST },
    ]);
  });

  it(`heaven stays shut to the Fallen Angel, who is chained for ${DIVINE_CHAINS_ROUNDS} rounds`, () => {
    const draft = land(game("hellsDrag"), 10, { kind: "portal", to: 20, realm: "celestial" });
    expect(hero(draft)).toMatchObject({
      position: 10,
      realmEntry: null,
      skipTurns: DIVINE_CHAINS_ROUNDS,
      chained: DIVINE_CHAINS_ROUNDS,
    });
    expect(draft.events).toEqual([{ type: "heavenBarred", playerId: "hero", tile: 10, rounds: DIVINE_CHAINS_ROUNDS }]);
  });

  it("hell lets the Fallen Angel in", () => {
    const draft = land(game("hellsDrag"), 15, { kind: "portal", to: 25, realm: "infernal" });
    expect(hero(draft).position).toBe(HELL_FIRST);
  });

  it("heaven lets anyone else in", () => {
    expect(hero(land(game(), 10, { kind: "portal", to: 20, realm: "celestial" })).position).toBe(HEAVEN_FIRST);
  });
});

describe("blessing tiles", () => {
  it(`energy gives ${BLESSING_ENERGY}, only what still fits the bar`, () => {
    expect(hero(land(game(null, { energy: 3 }), 30, { kind: "blessing", blessing: "energy" })).energy).toBe(
      3 + BLESSING_ENERGY,
    );
    const full = land(game(null, { energy: MAX_ENERGY - 1 }), 30, { kind: "blessing", blessing: "energy" });
    expect(hero(full).energy).toBe(MAX_ENERGY);
    expect(full.events).toEqual([
      { type: "blessingReceived", playerId: "hero", blessing: "energy", tile: 30, energyGained: 1 },
    ]);
  });

  it("energy gives nothing to someone burning on Akane's fire", () => {
    const draft = land(game(null, { energy: 3, burning: 2 }), 30, { kind: "blessing", blessing: "energy" });
    expect(hero(draft).energy).toBe(3);
  });

  it("the shield raises the Arcane Shield", () => {
    expect(hero(land(game(), 30, { kind: "blessing", blessing: "shield" })).shielded).toBe(true);
  });

  it("a charge tile fills one step, announcing the ability once it's ready", () => {
    const cycle = abilityCycle("doubleCast");
    const draft = land(game("doubleCast", { abilityCharge: cycle - 1 }), 30, { kind: "blessing", blessing: "charge" });
    expect(hero(draft).abilityCharge).toBe(cycle);
    expect(draft.events).toEqual([
      { type: "blessingReceived", playerId: "hero", blessing: "charge", tile: 30, energyGained: 0, charged: true },
      { type: "abilityReady", playerId: "hero", ability: "doubleCast" },
    ]);
  });

  it("a charge tile does nothing for a full bar or a passive", () => {
    const full = land(game("doubleCast", { abilityCharge: abilityCycle("doubleCast") }), 30, {
      kind: "blessing",
      blessing: "charge",
    });
    expect(full.events).toEqual([
      { type: "blessingReceived", playerId: "hero", blessing: "charge", tile: 30, energyGained: 0, charged: false },
    ]);
    const passive = land(game("weeding", { abilityCharge: 0 }), 30, { kind: "blessing", blessing: "charge" });
    expect(hero(passive).abilityCharge).toBe(0);
  });

  it("a timed blessing lasts its rounds", () => {
    const draft = land(game(), HEAVEN_FIRST, { kind: "blessing", blessing: "halo" });
    expect(hero(draft).blessings).toEqual([{ kind: "halo", turnsLeft: BLESSING_TURNS, fresh: true }]);
  });

  it("Seraphiel picks his timed blessing instead of taking the tile's", () => {
    const draft = land(game("seraphielBlessing"), HEAVEN_FIRST, { kind: "blessing", blessing: "halo" });
    expect(hero(draft).blessings).toEqual([]);
    expect(draft.pendingGrace).toEqual({ tile: HEAVEN_FIRST, offer: "blessing" });
  });

  it("Seraphiel takes the main path's energy like anyone", () => {
    const draft = land(game("seraphielBlessing", { energy: 0 }), 30, { kind: "blessing", blessing: "energy" });
    expect(hero(draft).energy).toBe(BLESSING_ENERGY);
    expect(draft.pendingGrace).toBeNull();
  });
});

describe("advance tiles", () => {
  it("walk the player to the destination, tile by tile", () => {
    const draft = land(game(), 30, { kind: "advance", to: 34 });
    expect(hero(draft).position).toBe(34);
    expect(draft.events).toEqual([
      { type: "advanceTriggered", playerId: "hero", from: 30, to: 34 },
      { type: "playerMoved", playerId: "hero", path: [31, 32, 33, 34] },
    ]);
  });

  it("reach the destination even with one of Zarek's rifts opened on the way", () => {
    const state = game();
    const rift = openRift(state.board, 31, "rival", { kind: "skipTurn" }, false);
    const draft = land({ ...state, board: linkRift(state.board, rift) }, 30, { kind: "advance", to: 34 });
    expect(hero(draft).position).toBe(34);
  });
});

describe("other tiles", () => {
  it("an extra turn tile grants another turn", () => {
    const draft = land(game(), 30, { kind: "extraTurn" });
    expect(draft.extraTurn).toBe(true);
    expect(draft.events).toEqual([{ type: "extraTurnGranted", playerId: "hero", tile: 30 }]);
  });

  it("a lost-turn tile only costs the turn when the caller says it strikes", () => {
    expect(hero(land(game(), 30, { kind: "skipTurn" })).skipTurns).toBe(0);
    expect(hero(land(game(), 30, { kind: "skipTurn" }, true)).skipTurns).toBe(1);
  });

  it("a card tile draws the top of the deck", () => {
    const draft = land(game(null, { hand: [], deck: cards("windStep", "luckyCharm") }), 30, { kind: "card" });
    expect(hero(draft).hand).toEqual([{ uid: "c0", cardId: "windStep" }]);
    expect(hero(draft).deck).toEqual([{ uid: "c1", cardId: "luckyCharm" }]);
  });

  it("a card tile draws nothing with the deck and discard pile both empty", () => {
    const draft = land(game(null, { hand: [], deck: [], discard: [] }), 30, { kind: "card" });
    expect(hero(draft).hand).toEqual([]);
    expect(draft.events).toEqual([]);
  });

  it("a card tile reshuffles the discard pile when the deck is empty", () => {
    const draft = land(game(null, { hand: [], deck: [], discard: [card("windStep")] }), 30, { kind: "card" });
    expect(hero(draft).hand.map((held) => held.cardId)).toEqual(["windStep"]);
  });

  it("a card tile asks for a discard with the hand full", () => {
    const hand = copies("windStep", HAND_LIMIT, "h");
    const draft = land(game(null, { hand, deck: cards("luckyCharm") }), 30, { kind: "card" });
    expect(hero(draft).hand).toEqual(hand);
    expect(draft.overflow).toEqual([{ playerId: "hero", card: { uid: "c0", cardId: "luckyCharm" } }]);
  });

  it("a relic hands that very card, a fresh copy, without touching the deck", () => {
    const deck = cards("windStep");
    const draft = land(game(null, { hand: [], deck }), HEAVEN_FIRST + 1, { kind: "card", cardId: "ascension" });
    expect(hero(draft).hand.map((held) => held.cardId)).toEqual(["ascension"]);
    expect(hero(draft).deck).toEqual(deck);
  });

  it("Seraphiel picks his relic", () => {
    const draft = land(game("seraphielBlessing", { hand: [] }), HEAVEN_FIRST + 1, {
      kind: "card",
      cardId: "ascension",
    });
    expect(hero(draft).hand).toEqual([]);
    expect(draft.pendingGrace).toEqual({ tile: HEAVEN_FIRST + 1, offer: "relic" });
  });

  it("traps, curses and plain tiles are left to the harm rules", () => {
    for (const effect of [{ kind: "trap", to: 20 }, { kind: "curse", curse: "drain" }, { kind: "none" }] as const) {
      const draft = land(game(), 30, effect);
      expect(hero(draft).position).toBe(30);
      expect(draft.events).toEqual([]);
    }
  });
});
