import { describe, expect, it } from "vitest";
import type { BoardDefinition } from "../../board/board";
import {
  activate,
  card,
  cards,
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
import type { CardInstance, GameState } from "../../core/state";
import { FLAGELLATION_BACK, FLAGELLATION_CHARGE, FLAGELLATION_INK, JUDGMENT_CLAUSES, TAMPERED_DISCOUNT } from "./cards";
import { FALSE_SCROLL_POISON, POISON_BACKLASH, SCROLL_BREAK_ENERGY } from "./contract";
import { INK_MAX, PROPHECY_CHARGE, PROPHECY_ENERGY, PROPHECY_SURCHARGE } from "./prophecy";
import { ASH_ENERGY, ASH_INK, FLESH_PUSH } from "./seals";
import type { Prophecy } from "./types";
import { ARCANE_BLAST_PUSH } from "../../cards/effects";
import { instanceCost } from "../../cards/catalog";
import { projectEvents } from "../../core/projection";
import { HIDDEN } from "../../core/hidden";

const BOARD: BoardDefinition = { size: 120, effects: { 50: { kind: "trap", to: 46 } } };

const duel = () => newGame(BOARD, { scribe: "poisonedContract", rival: "doubleCast" });
const holding = (state: GameState, ...ids: Parameters<typeof cards>) =>
  withPlayer(state, "scribe", { hand: cards(...ids), energy: 10 });
const tally = { die: null, cards: 0, ability: false, gained: false, misstep: false, approach: false };
const prophecy = (clauses: Prophecy["clauses"]): Prophecy => ({ owner: "scribe", clauses, armed: false, tally });
const scrolls = (): CardInstance[] => [
  { uid: "true", cardId: "sealedScroll", scroll: { owner: "scribe", genuine: true } },
  { uid: "false", cardId: "sealedScroll", scroll: { owner: "scribe", genuine: false } },
];

describe("Blood Prophecy (passive)", () => {
  it("gains a drop as his turn starts and whenever an opponent plays a card", () => {
    const afterRound = roll(roll(duel(), "scribe", 1).state, "rival", 1).state;
    expect(playerOf(afterRound, "scribe").scribe.ink).toBe(1);
    const rival = withPlayer(onTurnOf(duel(), "rival"), "rival", { hand: cards("windStep"), energy: 5 });
    expect(playerOf(play(rival, "rival", "c0").state, "scribe").scribe.ink).toBe(1);
  });

  it(`with ${INK_MAX} drops he writes a two-clause prophecy and the ink empties`, () => {
    const full = withPlayer(duel(), "scribe", { scribe: { ink: INK_MAX } });
    const { state } = send(full, {
      type: "writeProphecy",
      playerId: "scribe",
      targetId: "rival",
      clauses: ["hasty", "restless"],
    });
    expect(playerOf(state, "scribe").scribe.ink).toBe(0);
    expect(playerOf(state, "rival").prophecy?.clauses).toEqual(["hasty", "restless"]);
    expectRuleError(
      () =>
        send(duel(), { type: "writeProphecy", playerId: "scribe", targetId: "rival", clauses: ["hasty", "restless"] }),
      "INK_NOT_FULL",
    );
    expectRuleError(
      () => send(full, { type: "writeProphecy", playerId: "scribe", targetId: "rival", clauses: ["hasty", "hasty"] }),
      "INVALID_CLAUSES",
    );
  });

  it("one clause met costs energy, charge and a star on every card in hand", () => {
    const start = withPlayers(onTurnOf(duel(), "rival"), {
      rival: {
        prophecy: { ...prophecy(["hasty", "restless"]), armed: true },
        energy: 5,
        abilityCharge: 2,
        hand: cards("windStep"),
      },
      scribe: { energy: 0, abilityCharge: 0 },
    });
    const { state, events } = roll(start, "rival", 5);
    expect(eventsOfType(events, "prophecyJudged")).toEqual([expect.objectContaining({ hits: 1 })]);
    const rival = playerOf(state, "rival");
    expect(rival.prophecy).toBeNull();
    expect(rival.abilityCharge).toBeLessThanOrEqual(2 - PROPHECY_CHARGE + 1);
    expect(rival.hand[0]?.surcharge).toBe(PROPHECY_SURCHARGE);
    expect(playerOf(state, "scribe").energy).toBeGreaterThanOrEqual(PROPHECY_ENERGY);
  });

  it("both clauses met cost twice as much; none, nothing", () => {
    const start = withPlayers(onTurnOf(duel(), "rival"), {
      rival: { prophecy: { ...prophecy(["hasty", "restrained"]), armed: true }, energy: 8, hand: cards("windStep") },
    });
    const twice = roll(start, "rival", 5).state;
    expect(playerOf(twice, "rival").hand[0]?.surcharge).toBe(2 * PROPHECY_SURCHARGE);
    const missed = withPlayers(onTurnOf(duel(), "rival"), {
      rival: { prophecy: { ...prophecy(["hesitant", "restless"]), armed: true }, hand: cards("windStep") },
    });
    const { state, events } = roll(missed, "rival", 5);
    expect(eventsOfType(events, "prophecyJudged")).toEqual([expect.objectContaining({ hits: 0, energy: 0 })]);
    expect(playerOf(state, "rival").hand[0]?.surcharge).toBeUndefined();
  });

  it("is armed at its target's next turn, and judged when that turn ends", () => {
    const full = withPlayer(duel(), "scribe", { scribe: { ink: INK_MAX } });
    const written = send(full, {
      type: "writeProphecy",
      playerId: "scribe",
      targetId: "rival",
      clauses: ["restrained", "hasty"],
    }).state;
    const theirTurn = roll(written, "scribe", 1).state;
    expect(playerOf(theirTurn, "rival").prophecy?.armed).toBe(true);
    const judged = roll(theirTurn, "rival", 6);
    expect(eventsOfType(judged.events, "prophecyJudged")).toEqual([expect.objectContaining({ hits: 2 })]);
  });
});

describe("Blood Prophecy judging", () => {
  it("counts an energy tile as clean ground, and only the writer learns which clauses came true", () => {
    const board: BoardDefinition = { size: 120, effects: { 6: { kind: "blessing", blessing: "energy" } } };
    const start = withPlayers(onTurnOf(newGame(board, { scribe: "poisonedContract", rival: "doubleCast" }), "rival"), {
      rival: { prophecy: { ...prophecy(["cleanGround", "hesitant"]), armed: true } },
    });
    const { events } = roll(start, "rival", 5);
    expect(eventsOfType(events, "prophecyJudged")).toEqual([
      expect.objectContaining({ hits: 1, clauses: ["cleanGround", "hesitant"], met: ["cleanGround"] }),
    ]);
    const seen = projectEvents(events, "rival");
    expect(eventsOfType(seen, "prophecyJudged")[0]?.met).toEqual([HIDDEN]);
  });
});

describe("Poisoned Contract", () => {
  it("slips two Sealed Scrolls into the target's hand, one true, one false", () => {
    const { state } = activate(readyAbility(duel(), "scribe"), "scribe", { targetId: "rival" });
    const held = playerOf(state, "rival").hand.filter((held) => held.scroll);
    expect(held.map((scroll) => scroll.scroll?.genuine).sort()).toEqual([false, true]);
  });

  it("poisons one card each round the scrolls stay; scrolls can't be played or discarded", () => {
    const start = withPlayer(duel(), "rival", { hand: [...scrolls(), ...cards("windStep", "luckyCharm")] });
    const next = roll(start, "scribe", 1).state;
    expect(playerOf(next, "rival").hand.filter((held) => held.poisoned)).toHaveLength(1);
    expectRuleError(() => play(onTurnOf(start, "rival"), "rival", "true"), "SEALED_SCROLL");
  });

  it(`the true scroll, sacrificed for ${SCROLL_BREAK_ENERGY}, tears both up`, () => {
    const start = withPlayer(onTurnOf(duel(), "rival"), "rival", { hand: [...scrolls(), card("windStep")], energy: 5 });
    const { state } = send(start, { type: "breakScroll", playerId: "rival", cardUid: "true" });
    const rival = playerOf(state, "rival");
    expect(rival.energy).toBe(5 - SCROLL_BREAK_ENERGY);
    expect(rival.hand.some((held) => held.scroll)).toBe(false);
  });

  it(`the false one poisons ${FALSE_SCROLL_POISON} cards and comes back`, () => {
    const start = withPlayer(onTurnOf(duel(), "rival"), "rival", {
      hand: [...scrolls(), ...cards("windStep", "luckyCharm", "oracleEye")],
      energy: 5,
    });
    const { state } = send(start, { type: "breakScroll", playerId: "rival", cardUid: "false" });
    const rival = playerOf(state, "rival");
    expect(rival.hand.filter((held) => held.poisoned)).toHaveLength(FALSE_SCROLL_POISON);
    expect(rival.hand.filter((held) => held.scroll)).toHaveLength(2);
    // The new false scroll takes the torn one's uid, so nothing tells the true one apart.
    expect(
      rival.hand
        .filter((held) => held.scroll)
        .map((held) => held.uid)
        .sort(),
    ).toEqual(["false", "true"]);
  });

  it("a poisoned card turns on its player: aimed ones hit them, others throw them back", () => {
    const blast = withPlayers(onTurnOf(duel(), "rival"), {
      rival: { position: 30, energy: 9, hand: [{ uid: "p", cardId: "arcaneBlast", poisoned: true }] },
    });
    expect(playerOf(play(blast, "rival", "p", { targetId: "scribe" }).state, "rival").position).toBe(
      30 - ARCANE_BLAST_PUSH,
    );
    const step = withPlayers(onTurnOf(duel(), "rival"), {
      rival: { position: 30, energy: 9, hand: [{ uid: "p", cardId: "windStep", poisoned: true }] },
    });
    expect(playerOf(play(step, "rival", "p").state, "rival").position).toBe(30 - POISON_BACKLASH);
    const dice = withPlayers(onTurnOf(duel(), "rival"), {
      rival: { energy: 9, hand: [{ uid: "p", cardId: "luckyCharm", poisoned: true }] },
    });
    expect(playerOf(play(dice, "rival", "p").state, "rival").reversedRolls).toBe(1);
  });
});

describe("the Flesh Scribe's cards", () => {
  it(`Self-Flagellation Ink: ${FLAGELLATION_BACK} back, +${FLAGELLATION_INK} ink, +${FLAGELLATION_CHARGE} charge`, () => {
    const start = withPlayer(holding(duel(), "selfFlagellation"), "scribe", { position: 20 });
    const scribe = playerOf(play(start, "scribe", "c0").state, "scribe");
    expect(scribe.position).toBe(20 - FLAGELLATION_BACK);
    expect(scribe.scribe.ink).toBe(FLAGELLATION_INK);
    expect(scribe.abilityCharge).toBe(1 + FLAGELLATION_CHARGE);
  });

  it("Blood and Ash Seals: the Flesh throws back and poisons, the Ash pays its writer, even washed away", () => {
    const flesh: GameState = {
      ...withPlayers(onTurnOf(duel(), "rival"), { rival: { position: 10, hand: cards("windStep") } }),
      seals: [{ tile: 14, kind: "flesh", owner: "scribe" }],
    };
    const struck = playerOf(roll(flesh, "rival", 4).state, "rival");
    expect(struck.position).toBe(14 - FLESH_PUSH);
    expect(struck.hand.filter((held) => held.poisoned)).toHaveLength(1);
    const ash: GameState = {
      ...withPlayers(onTurnOf(duel(), "rival"), { rival: { position: 10 }, scribe: { energy: 0 } }),
      seals: [{ tile: 14, kind: "ash", owner: "scribe" }],
    };
    const paid = playerOf(roll(ash, "rival", 4).state, "scribe");
    expect(paid.scribe.ink).toBeGreaterThanOrEqual(ASH_INK);
    expect(paid.energy).toBeGreaterThanOrEqual(ASH_ENERGY);
    const written = play(holding(duel(), "bloodAndAshSeals"), "scribe", "c0").state;
    expect(written.seals.map((seal) => seal.kind).sort()).toEqual(["ash", "flesh"]);
  });

  it("Tampered Clause adds two clauses to a prophecy (his hand a star cheaper), or writes a fresh one", () => {
    const under = withPlayer(holding(duel(), "tamperedClause", "windStep"), "rival", {
      prophecy: prophecy(["hasty", "restless"]),
    });
    const { state } = play(under, "scribe", "c0", { targetId: "rival", clauses: ["approach", "misstep"] });
    expect(playerOf(state, "rival").prophecy?.clauses).toEqual(["hasty", "restless", "approach", "misstep"]);
    const windStep = playerOf(state, "scribe").hand.find((held) => held.cardId === "windStep");
    expect(windStep && instanceCost(windStep)).toBe(Math.max(0, 1 - TAMPERED_DISCOUNT));
    const fresh = play(holding(duel(), "tamperedClause"), "scribe", "c0", {
      targetId: "rival",
      clauses: ["approach", "misstep"],
    });
    expect(playerOf(fresh.state, "rival").prophecy?.clauses).toEqual(["approach", "misstep"]);
  });

  it("Cursed Hand Spasm makes the target play a random card; a scroll is sacrificed for free", () => {
    const start = withPlayer(holding(duel(), "cursedHandSpasm"), "rival", {
      hand: [
        { uid: "false", cardId: "sealedScroll", scroll: { owner: "scribe", genuine: false } },
        ...cards("windStep"),
      ],
      energy: 0,
    });
    const { state, events } = play(start, "scribe", "c0", { targetId: "rival" });
    expect(eventsOfType(events, "handSpasm")).toHaveLength(1);
    const forced = eventsOfType(events, "scrollBroken");
    if (forced.length > 0) expect(forced[0]).toMatchObject({ forced: true });
    else expect(eventsOfType(events, "cardPlayed").some((event) => event.playerId === "rival")).toBe(true);
    expect(playerOf(state, "rival").energy).toBe(0);
  });

  it(`Final Judgment: poison everywhere, ink full, a ${JUDGMENT_CLAUSES}-clause prophecy on the leader`, () => {
    const start = withPlayers(holding(duel(), "livingGrimoire"), {
      scribe: { position: 10 },
      rival: { position: 40, hand: cards("windStep", "luckyCharm", "oracleEye") },
    });
    const { state } = play(start, "scribe", "c0", { clauses: ["hasty", "approach", "misstep"] });
    expect(playerOf(state, "rival").hand.filter((held) => held.poisoned)).toHaveLength(2);
    expect(playerOf(state, "scribe")).toMatchObject({ position: 14, scribe: { ink: INK_MAX } });
    expect(playerOf(state, "rival").prophecy?.clauses).toHaveLength(JUDGMENT_CLAUSES);
  });
});
