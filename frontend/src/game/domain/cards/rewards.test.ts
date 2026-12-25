import { describe, expect, it } from "vitest";
import { createBoard, linkRift, type BoardDefinition } from "../board/board";
import { openRift } from "../characters/zarek/rifts";
import { MAX_ENERGY } from "../core/energy";
import { at } from "../core/invariant";
import type { CardId } from "./catalog";
import { cardsOfLevel, DIVINE_CARDS, unlockedCards } from "./catalog";
import { characterDeck } from "./decks";
import { createGame } from "../core/engine";
import { STAR_REACH } from "./rewards";
import { card, expectRuleError, hasEvent, newGame, play, withPlayers } from "../testing";
import type { GameState, Player } from "../core/state";

const BOARD: BoardDefinition = {
  size: 60,
  effects: {
    10: { kind: "portal", to: 20, realm: "celestial" },
    15: { kind: "portal", to: 25, realm: "infernal" },
    35: { kind: "portal", to: 45, realm: "infernal" },
    40: { kind: "skipTurn" },
  },
};
const hell = at(
  createBoard(BOARD).tracks.filter(({ realm }) => realm === "infernal"),
  0,
);

const holding = (cardId: CardId, me: Partial<Player> = {}, rival: Partial<Player> = {}): GameState =>
  withPlayers(newGame(BOARD, { me: null, rival: null }), {
    me: { energy: MAX_ENERGY, hand: [card(cardId, "it")], ...me },
    rival,
  });
const use = (state: GameState) => play(state, "me", "it");
const mine = (state: GameState) => at(state.players, 0);

describe("Last Hope", () => {
  it("lies on one tile of hell, past its first ones", () => {
    const board = createBoard(BOARD);
    const good = hell.tiles.filter((tile) => {
      const { effect } = at(board.tiles, tile - 1);
      return effect.kind === "card" && effect.cardId === "lastHope";
    });
    expect(good).toHaveLength(1);
    expect(hell.tiles.indexOf(at(good, 0))).toBeGreaterThan(3);
  });

  it("leaves hell by the way in's own exit, full of energy, shielded and owing no turn", () => {
    const state = holding("lastHope", {
      position: at(hell.tiles, 7),
      realmEntry: { portal: 35, exit: 45 },
      energy: 0,
      skipTurns: 2,
    });
    expect(mine(use(state).state)).toMatchObject({ position: 45, energy: MAX_ENERGY, shielded: true, skipTurns: 0 });
  });

  it("does nothing outside hell", () => {
    expectRuleError(() => use(holding("lastHope", { position: 30 })), "NOT_IN_HELL");
  });

  it("is no relic of heaven, nor a card that comes up by lot", () => {
    expect(DIVINE_CARDS).not.toContain("lastHope");
    for (const level of [1, 2, 3, 4, 5]) expect(cardsOfLevel(level, { withOpponents: true })).not.toContain("lastHope");
  });
});

describe("Shooting Star", () => {
  it("falls on the tile of the rival ahead, which acts", () => {
    const { state } = use(holding("shootingStar", { position: 30 }, { position: 40 }));
    expect(mine(state)).toMatchObject({ position: 40, skipTurns: 1 });
  });

  it("reaches only so far, and only ahead", () => {
    for (const position of [30 + STAR_REACH + 1, 29, 30])
      expectRuleError(() => use(holding("shootingStar", { position: 30 }, { position })), "NO_STAR_TARGET");
  });

  it("neither leaves a realm nor follows anyone into one", () => {
    const inside = at(hell.tiles, 2);
    expectRuleError(() => use(holding("shootingStar", { position: 58 }, { position: inside })), "NO_STAR_TARGET");
    expectRuleError(() => use(holding("shootingStar", { position: inside }, { position: 59 })), "NO_STAR_TARGET");
  });
});

it("Answered Prayer gives a relic of heaven", () => {
  const { state } = use(holding("answeredPrayer"));
  expect(DIVINE_CARDS).toContain(at(mine(state).hand, 0).cardId);
});

it("Golden Hourglass plays another turn after this one", () => {
  const { state, events } = use(holding("goldenHourglass"));
  expect(hasEvent(events, "extraTurnGranted")).toBe(true);
  expect(state.bonusTurn).toBe(true);
});

describe("cards opened by level", () => {
  it("come in the deck of those who have the level, one copy each", () => {
    const opened = (level?: number | null) =>
      characterDeck(null, { withOpponents: true, level }).filter((id) => unlockedCards(null).includes(id));
    expect(opened()).toEqual([]);
    expect(opened(6)).toEqual([]);
    expect(opened(12)).toEqual(["shootingStar", "answeredPrayer"]);
    expect(opened(null)).toEqual(["shootingStar", "answeredPrayer", "goldenHourglass"]);
  });

  it("are each player's own", () => {
    const seat = (id: string, level: number) => ({ id, name: id, level });
    const { players } = createGame(BOARD, [seat("new", 1), seat("old", 20)], { seed: 7 });
    const has = (player: Player) => [...player.deck, ...player.hand].some(({ cardId }) => cardId === "goldenHourglass");
    expect(players.map(has)).toEqual([false, true]);
  });
});

describe("Shooting Star by a rift", () => {
  const { board } = newGame(BOARD, { me: null, rival: null });
  const rift = openRift(board, 26, "rival", { kind: "skipTurn" }, false);
  const by = (position: number, rival: number) =>
    play({ ...holding("shootingStar", { position }, { position: rival }), board: linkRift(board, rift) }, "me", "it");

  it("reaches whoever stands on one", () => {
    expect(hasEvent(by(24, rift.id).events, "cardTeleported")).toBe(true);
  });

  it("takes off from one", () => {
    expect(mine(by(rift.id, 28).state).position).toBe(28);
  });
});
