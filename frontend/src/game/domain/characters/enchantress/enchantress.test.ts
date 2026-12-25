import { describe, expect, it } from "vitest";
import { abilityCycle } from "../../abilities/charge";
import { cardCost } from "../../cards/catalog";
import { ARCANE_BLAST_PUSH } from "../../cards/effects";
import { projectEvents, projectState } from "../../core/projection";
import type { BoardDefinition } from "../../board/board";
import type { GameState } from "../../core/state";
import {
  activate,
  card,
  eventsOfType,
  expectRuleError,
  newGame,
  onTurnOf,
  play,
  playerOf,
  readyAbility,
  roll,
  send,
  withPlayer,
  withPlayers,
} from "../../testing";
import { INK_MAX } from "../scribe/prophecy";
import { BALL_REACH, GRAND_BALL_REACH, GRAND_BALL_ROUNDS } from "./ball";
import { BORROWED_ENERGY, KISS_ROUNDS } from "./cards";
import { CHARM_FEED, CHARM_ROUNDS, DIZZY_TILES, LOVE_ENERGY } from "./charm";

/** A trap at 26 that throws back to 10; everything else plain. */
const BOARD: BoardDefinition = { size: 60, effects: { 26: { kind: "trap", to: 10 } } };

/** The same with a way into hell, for the Fallen Angel's drag. */
const HELL_BOARD: BoardDefinition = {
  size: 60,
  effects: { ...BOARD.effects, 50: { kind: "portal", to: 55, realm: "infernal" } },
};

/** The Enchantress at 20, a rival far ahead at 40 and a third far behind at 5; the rival's turn. */
const trio = (): GameState =>
  onTurnOf(
    withPlayers(newGame(BOARD, { her: "crimsonBall", rival: "doubleCast", third: "doubleCast" }), {
      her: { position: 20, energy: 5 },
      rival: { position: 40, energy: 5 },
      third: { position: 5, energy: 5 },
    }),
    "rival",
  );
const charmedFor = (rounds: number) => ({ charm: { by: "her", rounds, dizzy: false } });

describe("the Enchantress's charm", () => {
  it("charms a rival who stops within 2 tiles of her, their own turn not counting against it", () => {
    const { state, events } = roll(withPlayer(trio(), "rival", { position: 16 }), "rival", 2);
    expect(playerOf(state, "rival").charm).toEqual({ by: "her", rounds: CHARM_ROUNDS, dizzy: false });
    expect(eventsOfType(events, "charmed")).toEqual([
      { type: "charmed", playerId: "rival", by: "her", rounds: CHARM_ROUNDS + 1, gained: CHARM_ROUNDS, cause: "near" },
    ]);
  });

  it("charms every rival within 2 tiles of where she herself stops", () => {
    const start = onTurnOf(
      withPlayers(trio(), { rival: { position: 25 }, third: { position: 21 }, her: { position: 20 } }),
      "her",
    );
    const { state, events } = roll(start, "her", 3);
    expect(playerOf(state, "rival").charm?.rounds).toBe(CHARM_ROUNDS);
    expect(playerOf(state, "third").charm?.rounds).toBe(CHARM_ROUNDS);
    expect(eventsOfType(events, "charmed").map((event) => event.playerId)).toEqual(["rival", "third"]);
  });

  it("skips a warded rival when she stops, charming the rest", () => {
    const start = onTurnOf(
      withPlayers(trio(), { rival: { position: 25, untamed: 2 }, third: { position: 21 }, her: { position: 20 } }),
      "her",
    );
    const { state } = roll(start, "her", 3);
    expect(playerOf(state, "rival").charm).toBeNull();
    expect(playerOf(state, "third").charm?.rounds).toBe(CHARM_ROUNDS);
  });

  it("goes by where the move really ends: a trap beside her throws the rival back uncharmed", () => {
    const start = withPlayers(trio(), { her: { position: 25 }, rival: { position: 24 } });
    const { state } = roll(start, "rival", 2);
    expect(playerOf(state, "rival").position).toBe(10);
    expect(playerOf(state, "rival").charm).toBeNull();
  });

  it("leaves alone a rival who stops 3 tiles away", () => {
    const { state } = roll(withPlayer(trio(), "rival", { position: 15 }), "rival", 2);
    expect(playerOf(state, "rival").charm).toBeNull();
  });

  it("adds up: stopping near her again stacks the rounds", () => {
    const start = withPlayer(trio(), "rival", { position: 16, ...charmedFor(2) });
    const { state } = roll(start, "rival", 2);
    expect(playerOf(state, "rival").charm?.rounds).toBe(2 + CHARM_ROUNDS - 1);
  });

  it("is kept off by a ward, but a ward never breaks a charm already cast", () => {
    const warded = roll(withPlayer(trio(), "rival", { position: 16, untamed: 2 }), "rival", 2).state;
    expect(playerOf(warded, "rival").charm).toBeNull();
    const held = roll(withPlayer(trio(), "rival", { untamed: 2, ...charmedFor(3) }), "rival", 1).state;
    expect(playerOf(held, "rival").charm?.rounds).toBe(2);
  });

  it("feeds her ability each time a charmed rival rolls, and wears off round by round", () => {
    const start = withPlayer(trio(), "rival", charmedFor(1));
    const { state, events } = roll(start, "rival", 1);
    expect(playerOf(state, "her").abilityCharge).toBe(playerOf(start, "her").abilityCharge + CHARM_FEED);
    expect(eventsOfType(events, "charmFed")).toEqual([{ type: "charmFed", playerId: "her", from: "rival", charge: 1 }]);
    expect(playerOf(state, "rival").charm).toBeNull();
    expect(eventsOfType(events, "charmFaded")).toEqual([{ type: "charmFaded", playerId: "rival", by: "her" }]);
  });

  it("is not broken by a Healing Herb, only by the Elixir of Life", () => {
    const herb = { ...card("healingHerb", "herb") };
    const elixir = { ...card("healingHerb", "elixir"), fused: true };
    const start = withPlayer(trio(), "rival", { hand: [herb, elixir], energy: 5, ...charmedFor(3) });
    expect(playerOf(play(start, "rival", "herb").state, "rival").charm).not.toBeNull();
    const { state, events } = play(start, "rival", "elixir");
    expect(playerOf(state, "rival").charm).toBeNull();
    expect(eventsOfType(events, "charmFaded")).toEqual([
      { type: "charmFaded", playerId: "rival", by: "her", broken: true },
    ]);
  });
});

describe("love: aiming at her", () => {
  const blasting = (state: GameState) => withPlayer(state, "rival", { hand: [card("arcaneBlast", "blast")] });

  it("a charmed rival's attack is lost, and pays her", () => {
    const start = blasting(withPlayer(trio(), "rival", charmedFor(2)));
    const { state, events } = play(start, "rival", "blast", { targetId: "her" });
    expect(playerOf(state, "her")).toMatchObject({ position: 20, energy: 5 + LOVE_ENERGY });
    expect(playerOf(state, "rival").hand).toEqual([]);
    expect(eventsOfType(events, "loveRefused")).toEqual([
      { type: "loveRefused", playerId: "rival", targetId: "her", energyGained: LOVE_ENERGY, cardId: "arcaneBlast" },
    ]);
  });

  it("anyone else's goes through and charms them", () => {
    const { state } = play(blasting(trio()), "rival", "blast", { targetId: "her" });
    expect(playerOf(state, "her").position).toBe(20 - ARCANE_BLAST_PUSH);
    expect(playerOf(state, "rival").charm).toEqual({ by: "her", rounds: CHARM_ROUNDS + 1, dizzy: false });
  });

  it("her Love Shield lies face down, then turns the next attack onto her charmed leader", () => {
    const set = play(
      onTurnOf(withPlayer(trio(), "her", { hand: [card("loveShield", "shield")] }), "her"),
      "her",
      "shield",
    );
    expect(playerOf(set.state, "her").enchantress.loveShield?.uid).toBe("shield");
    expect(playerOf(set.state, "her").discard.some((pile) => pile.uid === "shield")).toBe(false);
    expect(playerOf(projectState(set.state, "rival"), "her").enchantress.loveShield).toBeNull();
    const seen = projectEvents(set.events, "rival");
    expect(eventsOfType(seen, "cardPlayed")[0]?.card.cardId).toBe("hidden");
    expect(eventsOfType(seen, "loveShieldSet")).toEqual([]);

    const next = { ...set.state, cardsPlayedThisTurn: 0 };
    const start = blasting(onTurnOf(withPlayer(next, "third", { position: 30, ...charmedFor(2) }), "rival"));
    const { state, events } = play(start, "rival", "blast", { targetId: "her" });
    expect(playerOf(state, "her").position).toBe(20);
    expect(playerOf(state, "third").position).toBe(30 - ARCANE_BLAST_PUSH);
    expect(playerOf(state, "her").enchantress.loveShield).toBeNull();
    expect(eventsOfType(events, "loveShieldStruck")).toEqual([
      {
        type: "loveShieldStruck",
        playerId: "her",
        attackerId: "rival",
        redirectedTo: "third",
        cardId: "arcaneBlast",
      },
    ]);
  });

  it("her Love Shield stops the attack outright when no charmed one can take it", () => {
    const shielded = withPlayer(trio(), "her", { enchantress: { loveShield: card("loveShield", "shield") } });
    const { state, events } = play(blasting(shielded), "rival", "blast", { targetId: "her" });
    expect(playerOf(state, "her").position).toBe(20);
    expect(playerOf(state, "her").enchantress.loveShield).toBeNull();
    expect(playerOf(state, "her").discard.some((pile) => pile.uid === "shield")).toBe(true);
    expect(playerOf(state, "rival").charm?.by).toBe("her");
    expect(eventsOfType(events, "loveShieldStruck")[0]?.redirectedTo).toBeNull();
  });
});

describe("every kit's strike on her", () => {
  type Kit = Parameters<typeof newGame>[1][string];
  /** The attacker on 30 with her leading on 40 and a third far behind; everyone can pay. */
  const against = (ability: Kit, patch: Parameters<typeof withPlayer>[2] = {}) =>
    withPlayers(newGame(HELL_BOARD, { foe: ability, her: "crimsonBall", third: "doubleCast" }), {
      foe: { position: 30, energy: 10, ...patch },
      her: { position: 40, energy: 3, hand: [card("windStep", "h1"), card("windStep", "h2"), card("windStep", "h3")] },
      third: { position: 5, energy: 5 },
    });
  const holds = (id: Parameters<typeof card>[0]) => ({ hand: [card(id, "strike"), card("windStep", "spare")] });
  const useOn = (choice: Parameters<typeof activate>[2]) => (state: GameState) =>
    activate(readyAbility(state, "foe"), "foe", { targetId: "her", ...choice }, [5]);
  const playIt =
    (choice: Parameters<typeof play>[3] = {}) =>
    (state: GameState) =>
      play(state, "foe", "strike", choice);

  const strikes: [string, GameState, (state: GameState) => ReturnType<typeof play>][] = [
    ["Cronos halting time", against("timeWarp"), useOn({ power: "halt" })],
    ["Cronos reversing time", against("timeWarp"), useOn({ power: "reverse" })],
    ["Hell's Drag", against("hellsDrag"), useOn({})],
    ["the Poisoned Contract", against("poisonedContract"), useOn({})],
    ["Tenzai's bond", against("fourElements"), useOn({ element: "water" })],
    ["the Jester's bet", against("cardGamble", { hand: [card("windStep", "s1")] }), useOn({})],
    ["the Rift of the Abyss", against("hellsDrag", holds("abyssRift")), playIt({ targetId: "her" })],
    ["Scarlet Fever", against("fireZone", holds("scarletFever")), playIt()],
    ["Tenzai's lash", against("fourElements", holds("riptideLash")), playIt()],
    ["Tenzai's Convergence", against("fourElements", holds("elementalConvergence")), playIt()],
    [
      "a tampered clause",
      against("poisonedContract", holds("tamperedClause")),
      playIt({ targetId: "her", clauses: ["hasty", "restless"] }),
    ],
    [
      "the Blood Prophecy",
      against("poisonedContract", { scribe: { ink: INK_MAX } }),
      (state) =>
        send(state, { type: "writeProphecy", playerId: "foe", targetId: "her", clauses: ["hasty", "restless"] }),
    ],
  ];

  it.each(strikes)("%s: goes through and charms them for 2 rounds", (_, start, strike) => {
    const { state, events } = strike(start);
    expect(eventsOfType(events, "charmed")).toMatchObject([{ playerId: "foe", by: "her", gained: CHARM_ROUNDS }]);
    expect(eventsOfType(events, "loveRefused")).toEqual([]);
    const bound = state.elementals.tethers.some((tether) => tether.target === "her");
    if (!bound) expect(playerOf(state, "her")).not.toEqual(playerOf(start, "her"));
  });

  it.each(strikes)("%s: from a charmed one it's lost, leaving her only the energy", (_, start, strike) => {
    const { state, events } = strike(withPlayer(start, "foe", charmedFor(3)));
    expect(eventsOfType(events, "loveRefused")).toMatchObject([{ playerId: "foe", targetId: "her" }]);
    const { position, hand, skipTurns, reversedRolls, burning, prophecy, energy } = playerOf(state, "her");
    const before = playerOf(start, "her");
    expect({ position, hand, skipTurns, reversedRolls, burning, prophecy }).toEqual({
      position: before.position,
      hand: before.hand,
      skipTurns: before.skipTurns,
      reversedRolls: before.reversedRolls,
      burning: before.burning,
      prophecy: before.prophecy,
    });
    expect(energy).toBe(before.energy + LOVE_ENERGY);
    expect(state.elementals.tethers).toEqual([]);
  });

  it("a refused bet is lost before the die: only the charge is spent", () => {
    const start = withPlayer(against("cardGamble", { hand: [card("windStep", "s1")] }), "foe", charmedFor(3));
    const { state, events } = useOn({})(start);
    expect(eventsOfType(events, "gambleRolled")).toEqual([]);
    expect(playerOf(state, "foe")).toMatchObject({ energy: 10, hand: playerOf(start, "foe").hand, abilityCharge: 0 });
  });

  it("her Love Shield turns a bet onto her charmed leader", () => {
    const shielded = withPlayers(against("cardGamble", { hand: [card("windStep", "s1")] }), {
      her: { enchantress: { loveShield: card("loveShield", "shield") } },
      third: { ...charmedFor(3), hand: [card("windStep", "t1"), card("windStep", "t2")] },
    });
    const { state } = useOn({})(shielded);
    expect(playerOf(state, "her").hand).toHaveLength(3);
    expect(playerOf(state, "third").hand).toHaveLength(0);
  });

  it("the Eternal Eclipse hypnotises whoever else leads, but not her", () => {
    const start = withPlayers(against("ocularAwakening", { ...holds("eternalEclipse"), ...charmedFor(3) }), {
      third: { position: 35 },
    });
    const { state } = playIt()(start);
    expect(playerOf(state, "her").position).toBe(40);
    expect(playerOf(state, "third").position).not.toBe(35);
  });

  it("the All-in is the exception: it takes from her all the same", () => {
    const hand = [card("allIn", "strike"), card("windStep", "s1"), card("windStep", "s2")];
    const start = against("cardGamble", { hand, ...charmedFor(3) });
    const { events } = send(
      start,
      { type: "playCard", playerId: "foe", cardUid: "strike", sacrificeUids: ["s1"] },
      [6],
    );
    expect(eventsOfType(events, "loveRefused")).toEqual([]);
  });
});

describe("the Crimson Ball", () => {
  const herTurn = (state: GameState) => readyAbility(onTurnOf(state, "her"), "her");

  it("charges in 5 turns and can't be used with nobody charmed", () => {
    expect(abilityCycle("crimsonBall")).toBe(5);
    expectRuleError(() => activate(herTurn(trio()), "her"), "NO_CHARMED");
  });

  it("walks each charmed one their steps, onto the tile's effect, and leaves them dizzy without charming them any longer", () => {
    const start = herTurn(withPlayers(trio(), { rival: { position: 22, ...charmedFor(2) }, third: charmedFor(1) }));
    const { state, events } = activate(start, "her", {
      dance: [
        { targetId: "rival", steps: BALL_REACH },
        { targetId: "third", steps: -2 },
      ],
    });
    expect(playerOf(state, "rival")).toMatchObject({
      position: 10,
      charm: { by: "her", rounds: 2, dizzy: true },
    });
    expect(playerOf(state, "third")).toMatchObject({ position: 3, charm: { rounds: 1, dizzy: true } });
    expect(eventsOfType(events, "charmed")).toEqual([]);

    const dizzy = roll(onTurnOf(state, "rival"), "rival", 3).state;
    expect(playerOf(dizzy, "rival").position).toBe(10 + 3 - DIZZY_TILES);
    expect(playerOf(dizzy, "rival").charm?.dizzy).toBe(false);
  });

  it("refuses steps beyond its reach", () => {
    const start = herTurn(withPlayer(trio(), "rival", charmedFor(2)));
    expectRuleError(
      () => activate(start, "her", { dance: [{ targetId: "rival", steps: BALL_REACH + 1 }] }),
      "INVALID_DANCE",
    );
  });
});

describe("her cards", () => {
  const holding = (state: GameState, ...ids: Parameters<typeof card>[0][]) =>
    onTurnOf(withPlayer(state, "her", { hand: ids.map((id) => card(id, id)), energy: 10 }), "her");

  it("the Enchanted Kiss charms any rival for 4 rounds", () => {
    const { state } = play(holding(trio(), "enchantedKiss"), "her", "enchantedKiss", { targetId: "rival" });
    expect(playerOf(state, "rival").charm).toEqual({ by: "her", rounds: KISS_ROUNDS, dizzy: false });
  });

  it("the Forced Waltz needs two charmed and swaps her charmed leader with the last", () => {
    expectRuleError(
      () => play(holding(withPlayer(trio(), "rival", charmedFor(2)), "forcedWaltz"), "her", "forcedWaltz"),
      "NOT_ENOUGH_CHARMED",
    );
    const start = holding(withPlayers(trio(), { rival: charmedFor(2), third: charmedFor(2) }), "forcedWaltz");
    const { state } = play(start, "her", "forcedWaltz");
    expect(playerOf(state, "rival").position).toBe(5);
    expect(playerOf(state, "third").position).toBe(40);
  });

  it("the Borrowed Heart takes energy from the richest charmed one and isn't the turn's card", () => {
    const start = withPlayers(holding(trio(), "luckyCharm", "borrowedHeart"), {
      her: { energy: cardCost("luckyCharm") },
      rival: { energy: 6, ...charmedFor(2) },
      third: { energy: 2, ...charmedFor(2) },
    });
    const first = play(start, "her", "luckyCharm").state;
    const { state, events } = play(first, "her", "borrowedHeart");
    expect(playerOf(state, "her").energy).toBe(BORROWED_ENERGY);
    expect(playerOf(state, "rival").energy).toBe(6 - BORROWED_ENERGY);
    expect(state.cardsPlayedThisTurn).toBe(1);
    expect(eventsOfType(events, "heartBorrowed")).toEqual([
      { type: "heartBorrowed", playerId: "her", from: "rival", energy: BORROWED_ENERGY },
    ]);
    expectRuleError(
      () => play(withPlayer(holding(trio(), "borrowedHeart"), "her", { energy: 1 }), "her", "borrowedHeart"),
      "NO_CHARMED_ENERGY",
    );
  });

  it("the Grand Ball charms every unwarded rival for 5 rounds and dances them up to 10 tiles", () => {
    const start = withPlayer(holding(trio(), "grandBall", "windStep"), "third", { untamed: 2 });
    const { state } = play(start, "her", "grandBall", {
      sacrificeUids: ["windStep"],
      dance: [
        { targetId: "rival", steps: -GRAND_BALL_REACH },
        { targetId: "third", steps: GRAND_BALL_REACH },
      ],
    });
    expect(playerOf(state, "rival")).toMatchObject({ position: 30, charm: { rounds: GRAND_BALL_ROUNDS } });
    expect(playerOf(state, "third")).toMatchObject({ position: 5, charm: null });
  });
});
