import { describe, expect, it } from "vitest";
import { MAX_ENERGY } from "../../core/energy";
import type { CardId } from "../../cards/catalog";
import { projectEvents, projectState } from "../../core/projection";
import type { GameState, PlayerId } from "../../core/state";
import { botMove } from "../../bots/simpleBot";
import { TRAP_AND_CURSE_BOARD } from "../../testing/boards";
import {
  activate,
  cards,
  copies,
  expectRuleError,
  newGame,
  onTurnOf,
  playerOf,
  readyAbility,
  send,
  withPlayer,
  withPlayers,
  card,
} from "../../testing";
import {
  BLUFF_BACK,
  BLUFF_ENERGY,
  COIN_BACK,
  COIN_ENERGY,
  ROULETTE_BACK,
  ROULETTE_ENERGY,
  ROULETTE_PUSH,
} from "./cards";
import { CARD_GAMBLE_JACKPOT } from "./cardGamble";

const jester = (energy = 1, position = 8) =>
  withPlayer(newGame(TRAP_AND_CURSE_BOARD, { p1: "cardGamble", p2: null }), "p1", {
    hand: cards("coinToss", "healingHerb", "luckyCharm"),
    energy,
    position,
  });
/** Tosses with successive seeds until the coin lands on the side asked for. */
const toss = (state: GameState, heads: boolean) => {
  for (let seed = 0; seed < 50; seed++) {
    const tossed = playAt(state, "coinToss", seed);
    if (tossed.events.some((event) => event.type === "coinTossed" && event.heads === heads)) return tossed;
  }
  throw new Error("The coin never landed there");
};
const playAt = (state: GameState, cardId: string, seed = 1) => {
  const card = playerOf(state, "p1").hand.find((held) => held.cardId === cardId);
  return send(state, { type: "playCard", playerId: "p1", cardUid: card?.uid ?? "" }, [1], seed);
};

describe("Heads or Tails", () => {
  it("heads pays energy and leaves the turn's card to play", () => {
    const { state, events } = toss(jester(), true);
    expect(events).toContainEqual({ type: "coinTossed", playerId: "p1", heads: true, gained: COIN_ENERGY });
    expect(playerOf(state, "p1")).toMatchObject({ energy: 1 + COIN_ENERGY, position: 8 });
    const next = playAt(state, "luckyCharm");
    expectRuleError(() => playAt(next.state, "healingHerb"), "CARD_ALREADY_PLAYED");
  });

  it("tails walks her back and is the turn's card", () => {
    const { state, events } = toss(jester(), false);
    expect(events).toContainEqual({ type: "coinTossed", playerId: "p1", heads: false, gained: 0 });
    expect(playerOf(state, "p1")).toMatchObject({ energy: 1, position: 8 - COIN_BACK });
    expectRuleError(() => playAt(state, "luckyCharm"), "CARD_ALREADY_PLAYED");
  });

  it("costs nothing, never overfills the energy nor walks her off the start", () => {
    expect(playerOf(toss(jester(0), true).state, "p1").energy).toBe(COIN_ENERGY);
    expect(playerOf(toss(jester(MAX_ENERGY), true).state, "p1").energy).toBe(MAX_ENERGY);
    expect(playerOf(toss(jester(1, 1), false).state, "p1").position).toBe(jester().board.startTile);
  });

  it("is dead in anyone else's hand", () => {
    const stolen = withPlayer(newGame(TRAP_AND_CURSE_BOARD, { p1: "levitation" }), "p1", { hand: cards("coinToss") });
    expectRuleError(() => playAt(stolen, "coinToss"), "NOT_YOUR_CARD");
  });
});

/** The Jester holding `cardId` and two spares, against p2 and p3 with two plain cards each. */
const table = (cardId: CardId, abilities: { p2?: "silentVerdict" | null } = {}) =>
  withPlayers(newGame(TRAP_AND_CURSE_BOARD, { p1: "cardGamble", p2: abilities.p2 ?? null, p3: null }), {
    p1: { hand: [card(cardId, "own"), ...copies("oracleEye", 2, "p1:")], energy: 8, position: 12 },
    p2: { hand: copies("windStep", 2, "p2:"), energy: 5, position: 10, abilityCharge: 0 },
    p3: { hand: copies("healingHerb", 2, "p3:"), energy: 5, position: 13, abilityCharge: 0 },
  });
type Pick = Partial<{ targetId: PlayerId; colour: "red" | "black"; sacrificeUids: string[] }>;
const cast = (state: GameState, pick: Pick = {}, dice = [4], seed = 1) =>
  send(state, { type: "playCard", playerId: "p1", cardUid: "own", ...pick }, dice, seed);
const sizes = (state: GameState) => state.players.map((player) => player.hand.length);
const typesOf = (events: readonly { type: string }[]) => events.map((event) => event.type);

describe("Marked Card", () => {
  const marked = () => cast(table("markedCard")).state;

  it("waits for the die of fortune, one at a time", () => {
    const state = marked();
    expect(playerOf(state, "p1")).toMatchObject({ luckRigged: true, energy: 4 });
    const again = withPlayer({ ...state, cardsPlayedThisTurn: 0 }, "p1", { hand: [card("markedCard", "own")] });
    expectRuleError(() => cast(again), "LUCK_ALREADY_RIGGED");
  });

  it("isn't spent on the die she moves with", () => {
    const { state } = send(marked(), { type: "rollDice", playerId: "p1" }, [1]);
    expect(playerOf(state, "p1").luckRigged).toBe(true);
  });

  it.each([1, 2])("turns a losing %i into the jackpot", (die) => {
    const { state, events } = activate(readyAbility(marked(), "p1"), "p1", { targetId: "p2" }, [die]);
    expect(events).toContainEqual({
      type: "gambleRolled",
      playerId: "p1",
      value: CARD_GAMBLE_JACKPOT,
      won: true,
      rigged: die,
    });
    expect(playerOf(state, "p1").luckRigged).toBe(false);
  });

  it("leaves a winning die as it fell, and is spent all the same", () => {
    const { state, events } = activate(readyAbility(marked(), "p1"), "p1", { targetId: "p2" }, [4]);
    expect(events).toContainEqual({ type: "gambleRolled", playerId: "p1", value: 4, won: true });
    expect(playerOf(state, "p1").luckRigged).toBe(false);
  });
});

describe("Bluff", () => {
  const planted = () => cast(table("bluff"), { targetId: "p2" });
  const bluffed = (state: GameState) => playerOf(state, "p2").hand.find((held) => held.bluffedBy === "p1");
  /** p2 plays the bluffed card, with the rest of the hand and energy given. */
  const fallFor = (patch: { spare?: number; energy: number }) => {
    const start = withPlayer(planted().state, "p2", {
      hand: [{ ...card("windStep", "bait"), bluffedBy: "p1" }, ...copies("fateRune", patch.spare ?? 0, "spare")],
      energy: patch.energy,
    });
    return send(
      { ...onTurnOf(start, "p2"), cardsPlayedThisTurn: 0 },
      { type: "playCard", playerId: "p2", cardUid: "bait" },
    );
  };

  it("marks one card without a word to the others", () => {
    const { state, events } = planted();
    expect(playerOf(state, "p2").hand.filter((held) => held.bluffedBy)).toHaveLength(1);
    for (const viewer of ["p2", "p3", null]) {
      const seen = JSON.stringify([projectState(state, viewer), projectEvents(events, viewer, state)]);
      expect(seen).not.toContain("bluffedBy");
      expect(seen).not.toContain("bluffPlanted");
      const played = projectEvents(events, viewer, state).find((event) => event.type === "cardPlayed");
      expect(played).toMatchObject({ targetId: null, card: { cardId: "hidden" } });
    }
  });

  it("fails when played, the energy gone, and the player picks a card to hand over", () => {
    const { state } = fallFor({ spare: 2, energy: 5 });
    expect(playerOf(state, "p2")).toMatchObject({ position: 10, energy: 4 });
    expect(state.pendingBluff).toMatchObject({ playerId: "p2", by: "p1" });
    expectRuleError(() => send(state, { type: "rollDice", playerId: "p2" }), "BLUFF_PENDING");
    expectRuleError(() => send(state, { type: "payBluff", playerId: "p1", cardUid: "spare0" }), "NOT_YOUR_TURN");
    const paid = send(state, { type: "payBluff", playerId: "p2", cardUid: "spare1" }).state;
    expect(playerOf(paid, "p1").hand.map((held) => held.uid)).toContain("spare1");
    expect(playerOf(paid, "p2").hand.map((held) => held.uid)).toEqual(["spare0"]);
    expect(paid).toMatchObject({ pendingBluff: null, currentPlayerIndex: 1, cardsPlayedThisTurn: 1 });
  });

  it("forges a character's own card it's paid with", () => {
    const { state } = fallFor({ energy: 5, spare: 1 });
    const holding = withPlayer(state, "p2", { hand: [card("grandBall", "ball")] });
    const { events } = send(holding, { type: "payBluff", playerId: "p2", cardUid: "ball" });
    expect(events).toContainEqual({ type: "cardForged", playerId: "p1", from: "p2", original: "grandBall" });
  });

  it("a bot hands over its commonest card", () => {
    const { state } = fallFor({ energy: 5, spare: 1 });
    const holding = withPlayer(state, "p2", { hand: cards("abyssCall", "windStep", "fateRune") });
    expect(botMove(holding, "p2")).toEqual({ type: "payBluff", playerId: "p2", cardUid: "c1" });
  });

  it("takes energy from an empty hand, and tiles once that's gone too", () => {
    expect(playerOf(fallFor({ energy: 6 }).state, "p2").energy).toBe(5 - BLUFF_ENERGY);
    const broke = fallFor({ energy: 1 }).state;
    expect(playerOf(broke, "p2")).toMatchObject({ energy: 0, position: 10 - BLUFF_BACK });
    expect(broke.pendingBluff).toBeNull();
  });

  it("works for the Jester, if the bluffed card comes back to them", () => {
    const bait = bluffed(planted().state) ?? card("windStep");
    const start = withPlayer(table("bluff"), "p1", { hand: [{ ...bait, uid: "own" }] });
    expect(playerOf(cast(start).state, "p1").position).toBeGreaterThan(12);
  });

  it("can't be aimed at an empty hand", () => {
    expectRuleError(() => cast(withPlayer(table("bluff"), "p2", { hand: [] }), { targetId: "p2" }), "INVALID_TARGET");
  });
});

describe("Roulette", () => {
  /** Spins with successive seeds until it comes up as asked. */
  const spin = (state: GameState, colour: "red" | "black", won: boolean) => {
    for (let seed = 0; seed < 50; seed++) {
      const spun = cast(state, { colour }, [4], seed);
      if (spun.events.some((event) => event.type === "rouletteSpun" && event.won === won)) return spun;
    }
    throw new Error("The ball never landed there");
  };

  it("throws back only the opponents on the colour, and pays for each", () => {
    const red = spin(withPlayer(table("roulette"), "p1", { energy: 4 }), "red", true).state;
    expect(red.players.map((player) => player.position)).toEqual([12, 10 - ROULETTE_PUSH, 13]);
    expect(playerOf(red, "p1").energy).toBe(2 + ROULETTE_ENERGY);
    const black = spin(table("roulette"), "black", true).state;
    expect(black.players.map((player) => player.position)).toEqual([12, 10, 13 - ROULETTE_PUSH]);
  });

  it("spares the protected and those already at the start, who pay nothing", () => {
    const start = withPlayers(table("roulette"), { p2: { spectralArmour: 2 }, p3: { position: 1 } });
    for (const colour of ["red", "black"] as const) {
      const { state } = spin(start, colour, true);
      expect(state.players.map((player) => player.position)).toEqual([12, 10, 1]);
      expect(playerOf(state, "p1").energy).toBe(6);
    }
  });

  it("a miss walks her back", () => {
    const { state } = spin(table("roulette"), "red", false);
    expect(state.players.map((player) => player.position)).toEqual([12 - ROULETTE_BACK, 10, 13]);
  });

  it("needs a colour", () => {
    expectRuleError(() => cast(table("roulette")), "INVALID_COLOUR");
  });
});

describe("All-in", () => {
  const bet = (state: GameState, die: number) => cast(state, { sacrificeUids: ["p1:0"] }, [die]);

  it("a low roll pays one card to each opponent, while there are any", () => {
    const { state } = bet(table("allIn"), 2);
    // One of the two spares was burnt, so only one opponent is paid.
    expect(sizes(state)[0]).toBe(0);
    expect(sizes(state).reduce((total, size) => total + size)).toBe(5);
    expect(playerOf(state, "p1").energy).toBe(3);
  });

  it("a win takes one card from each", () => {
    expect(sizes(bet(table("allIn"), 4).state)).toEqual([3, 1, 1]);
  });

  it("the jackpot takes the two rarest of each and fills the energy", () => {
    const start = withPlayer(table("allIn"), "p2", {
      hand: cards("windStep", "fateSwap", "healingHerb", "mysticGate"),
    });
    const { state } = bet(start, 6);
    expect(playerOf(state, "p2").hand.map((held) => held.cardId)).toEqual(["windStep", "healingHerb"]);
    expect(playerOf(state, "p1").energy).toBe(MAX_ENERGY);
    expect(sizes(state)).toEqual([5, 2, 0]);
  });

  it("is turned away by a protected opponent only", () => {
    const { state, events } = bet(withPlayer(table("allIn"), "p2", { spectralArmour: 2 }), 6);
    expect(events).toContainEqual(expect.objectContaining({ type: "cardBlocked", targetId: "p2", cardId: "allIn" }));
    expect(sizes(state)).toEqual([3, 2, 0]);
  });

  it("forges the exclusive cards it steals", () => {
    const { events } = bet(withPlayer(table("allIn"), "p2", { hand: [card("grandBall")] }), 4);
    expect(typesOf(events)).toContain("cardForged");
  });

  it("comes back twice as hard from an armed Themis, once", () => {
    const start = withPlayer(readyAbility(table("allIn", { p2: "silentVerdict" }), "p2"), "p1", {
      hand: [card("allIn", "own"), ...copies("oracleEye", 5, "p1:")],
    });
    const { state, events } = bet(start, 4);
    expect(typesOf(events).filter((type) => type === "verdictPassed")).toHaveLength(1);
    expect(sizes(state)).toEqual([2, 4, 2]);
  });

  it("uses up a Marked Card", () => {
    const { state, events } = bet(withPlayer(table("allIn"), "p1", { luckRigged: true }), 1);
    expect(events).toContainEqual(expect.objectContaining({ type: "gambleRolled", value: 6, rigged: 1, allIn: true }));
    expect(playerOf(state, "p1").luckRigged).toBe(false);
  });

  it("asks for a card to burn and another left to lose", () => {
    const holding = (spares: number) =>
      withPlayer(table("allIn"), "p1", { hand: [card("allIn", "own"), ...copies("oracleEye", spares, "p1:")] });
    expectRuleError(() => cast(holding(0)), "NO_SACRIFICE");
    expectRuleError(() => bet(holding(1), 6), "NO_SACRIFICE");
    expect(typesOf(bet(holding(2), 6).events)).toContain("gambleRolled");
  });
});
