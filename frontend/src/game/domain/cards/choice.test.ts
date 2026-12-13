import { describe, expect, it } from "vitest";
import { cardTargets, validSacrifices, validTarget, validValue } from "./choice";
import { linkRift } from "../board/board";
import { DICE_SIDES } from "../core/dice";
import { NO_WARDEN } from "../characters/warden/types";
import { openRift } from "../characters/zarek/rifts";
import { MIRAGE_REACH } from "../characters/kage/cards";
import { SLIDE_REACH } from "../characters/fairy/cards";
import { card, cards, draftOf, expectRuleError, newGame, withPlayers } from "../testing";
import type { BoardDefinition } from "../board/board";
import type { CardId } from "./catalog";
import type { GameState, Player, PlayerId } from "../core/state";

/** Heaven's portal at 10 (its track from 61), hell's at 15 (its track from 79). */
const BOARD: BoardDefinition = {
  size: 60,
  effects: {
    10: { kind: "portal", to: 20, realm: "celestial" },
    15: { kind: "portal", to: 25, realm: "infernal" },
  },
};
const HEAVEN_FIRST = 61;
const HELL_FIRST = 79;

const game = (patches: Record<PlayerId, Partial<Player>> = {}, board = BOARD): GameState =>
  withPlayers(newGame(board, { hero: "doubleCast", rival: null, third: null }), patches);
const targets = (state: GameState, cardId: CardId) =>
  cardTargets(state, state.players, "hero", cardId).map((player) => player.id);

describe("cardTargets", () => {
  it("lists every opponent on the main path, protected ones too", () => {
    const state = game({
      hero: { position: 30 },
      rival: { position: 40, spectralArmour: 2 },
      third: { position: 2, untamed: 1 },
    });
    expect(targets(state, "arcaneBlast")).toEqual(["rival", "third"]);
  });

  it("leaves out opponents in another realm, and reaches only those in the same one", () => {
    const state = game({ hero: { position: 30 }, rival: { position: HELL_FIRST }, third: { position: HEAVEN_FIRST } });
    expect(targets(state, "arcaneBlast")).toEqual([]);
    const inHell = withPlayers(state, { hero: { position: HELL_FIRST + 3 } });
    expect(targets(inHell, "arcaneBlast")).toEqual(["rival"]);
  });

  it("can't pick a Warden out of sight, unless his Hollow Clone stands in for him", () => {
    const unseen = { ...NO_WARDEN, shadow: 2 };
    const state = game({ hero: { position: 30 }, rival: { position: 40, warden: unseen } });
    expect(targets(state, "arcaneBlast")).toEqual(["third"]);
    const decoy = withPlayers(state, { rival: { warden: { ...unseen, clone: 41 } } });
    expect(targets(decoy, "arcaneBlast")).toEqual(["rival", "third"]);
  });

  it("the Call of the Abyss only reaches the main path, and only on a board with hell", () => {
    const state = game({ hero: { position: HELL_FIRST }, rival: { position: HELL_FIRST + 2 } });
    expect(targets(state, "abyssCall")).toEqual([]);
    const onPath = withPlayers(state, { hero: { position: 30 }, rival: { position: 40 } });
    expect(targets(onPath, "abyssCall")).toEqual(["rival", "third"]);
    expect(targets(game({}, { size: 60, effects: {} }), "abyssCall")).toEqual([]);
  });

  it("the Rift Call only reaches those with one of the player's rifts behind them", () => {
    const state = game({ hero: { position: 50 }, rival: { position: 40 }, third: { position: 12 } });
    const rift = openRift(state.board, 20, "hero", { kind: "skipTurn" }, false);
    const rifted = { ...state, board: linkRift(state.board, rift) };
    expect(targets(rifted, "riftCall")).toEqual(["rival"]);
    const othersRift = openRift(state.board, 20, "rival", { kind: "skipTurn" }, false);
    expect(targets({ ...state, board: linkRift(state.board, othersRift) }, "riftCall")).toEqual([]);
  });

  it(`Slippery Track only reaches those within ${SLIDE_REACH} tiles of her snow`, () => {
    const state = {
      ...game({ hero: { position: 2 }, rival: { position: 30 }, third: { position: 30 + SLIDE_REACH + 1 } }),
      enchantedTiles: [{ tile: 30 - SLIDE_REACH, owner: "hero" }],
    };
    expect(targets(state, "slipperyTrack")).toEqual(["rival"]);
    // Someone else's snow is no use to her.
    expect(
      targets({ ...state, enchantedTiles: [{ tile: 30 - SLIDE_REACH, owner: "third" }] }, "slipperyTrack"),
    ).toEqual([]);
  });

  it(`Scarlet Mirage only reaches those within ${MIRAGE_REACH} tiles of her own black fire`, () => {
    const flame = { tile: 30 + MIRAGE_REACH, owner: "hero", turnsLeft: 2, burnsLeft: 2 };
    const state = {
      ...game({ hero: { position: 2 }, rival: { position: 30 }, third: { position: 30 - 1 } }),
      blackFlames: [flame],
    };
    expect(targets(state, "scarletMirage")).toEqual(["rival"]);
  });
});

describe("validTarget", () => {
  const state = game({
    hero: { position: 30 },
    rival: { position: 40, spectralArmour: 2 },
    third: { position: HELL_FIRST },
  });

  it("accepts a protected opponent in reach: the BLOQUEADO is the play's to show", () => {
    expect(validTarget(draftOf(state), "hero", "arcaneBlast", "rival")).toBe("rival");
  });

  it("refuses no target, the player themself, someone in another realm and a stranger", () => {
    for (const target of [undefined, "hero", "third", "nobody"]) {
      expectRuleError(() => validTarget(draftOf(state), "hero", "arcaneBlast", target), "INVALID_TARGET");
    }
  });
});

describe("validSacrifices", () => {
  const supernova = card("scarletSupernova", "played");
  const hand = [supernova, ...cards("windStep", "luckyCharm")];

  it("takes exactly as many other hand cards as the card asks for", () => {
    expect(validSacrifices(hand, supernova, ["c1"])).toEqual([{ uid: "c1", cardId: "luckyCharm" }]);
  });

  it("refuses too few, too many, the card itself and cards not in hand", () => {
    for (const uids of [[], ["c0", "c1"], ["played"], ["gone"], ["c0", "played"]]) {
      expectRuleError(() => validSacrifices(hand, supernova, uids), "INVALID_SACRIFICE");
    }
  });

  it("refuses a Sealed Scroll: it only leaves the hand torn up", () => {
    const scroll = { ...card("windStep", "scroll"), scroll: { owner: "rival", genuine: true } };
    expectRuleError(() => validSacrifices([supernova, scroll], supernova, ["scroll"]), "INVALID_SACRIFICE");
  });

  it("asks nothing of a card without a sacrifice", () => {
    expect(validSacrifices(hand, card("windStep", "c0"))).toEqual([]);
    expectRuleError(() => validSacrifices(hand, card("windStep", "c0"), ["c1"]), "INVALID_SACRIFICE");
  });
});

describe("validValue", () => {
  it(`accepts a die face from 1 to ${DICE_SIDES}`, () => {
    expect(validValue(1)).toBe(1);
    expect(validValue(DICE_SIDES)).toBe(DICE_SIDES);
  });

  it("refuses no value, a face off the die and a fraction", () => {
    for (const value of [undefined, 0, DICE_SIDES + 1, 2.5, Number.NaN]) {
      expectRuleError(() => validValue(value), "INVALID_VALUE");
    }
  });
});
