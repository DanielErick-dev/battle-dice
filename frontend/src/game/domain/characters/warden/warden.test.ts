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
import { projectEvents } from "../../core/projection";
import type { GameState } from "../../core/state";
import { ECLIPSE_CARDS, ECLIPSE_ENERGY, ECLIPSE_ROUNDS, SILENT_STEP_CHARGE, SILENT_STEP_WALK } from "./cards";
import { STOLEN_SLOTS } from "./faceTheft";
import { PICKPOCKET_ENERGY } from "./pickpocket";
import { FADE_EVERY, FADE_ROUNDS, isUnseen } from "./shadow";
import { GHOST_ENERGY, GHOST_RANGE, GHOST_TRAPS } from "./specters";
import { NO_WARDEN, type WardenState } from "./types";

const BOARD: BoardDefinition = { size: 120, effects: {} };

const duel = () => newGame(BOARD, { warden: "faceTheft", rival: "timeWarp" });
const trio = () => newGame(BOARD, { warden: "faceTheft", rival: "timeWarp", akane: "fireZone" });
const holding = (state: GameState, ...ids: Parameters<typeof cards>) =>
  withPlayer(state, "warden", { hand: cards(...ids), energy: 10 });
const warden = (state: GameState, patch: Partial<WardenState>) =>
  withPlayer(state, "warden", { warden: { ...NO_WARDEN, ...patch } });
const shadowOf = (state: GameState) => playerOf(state, "warden").warden;

/** Both roll 1 once: a round. */
const round = (state: GameState) => roll(roll(state, "warden", 1).state, "rival", 1).state;

describe("No Trace (passive)", () => {
  it(`every ${FADE_EVERY} of his turns he fades for ${FADE_ROUNDS} rounds`, () => {
    let state = duel();
    for (let turn = 1; turn < FADE_EVERY; turn++) state = round(state);
    expect(isUnseen(playerOf(state, "warden"))).toBe(true);
    expect(shadowOf(state).shadow).toBe(FADE_ROUNDS);
    for (let turn = 0; turn < FADE_ROUNDS; turn++) state = round(state);
    expect(isUnseen(playerOf(state, "warden"))).toBe(false);
  });

  it("out of sight with no decoy he can't be picked by a card", () => {
    const start = withPlayer(warden(onTurnOf(duel(), "rival"), { shadow: 2 }), "rival", {
      hand: [card("arcaneBlast")],
      energy: 10,
    });
    expectRuleError(() => play(start, "rival", "test:arcaneBlast", { targetId: "warden" }), "INVALID_TARGET");
  });
});

describe("Hand in the shadow (passive)", () => {
  const past = (patch: Partial<WardenState>, rival: Parameters<typeof withPlayer>[2] = {}) =>
    withPlayer(withPlayer(warden(duel(), patch), "warden", { position: 10, energy: 1 }), "rival", {
      position: 12,
      energy: 5,
      ...rival,
    });

  it(`robs ${PICKPOCKET_ENERGY} from a rival he walks past unseen, telling nobody where`, () => {
    const { state, events } = roll(past({ shadow: 2 }), "warden", 4);
    const picked = eventsOfType(events, "pocketPicked");
    expect(picked).toEqual([{ type: "pocketPicked", playerId: "rival", by: "warden", energy: PICKPOCKET_ENERGY }]);
    expect(playerOf(state, "rival").energy).toBe(5 - PICKPOCKET_ENERGY);
    expect(projectEvents(events, "rival", state).map(({ type }) => type)).toContain("pocketPicked");
    expect(projectEvents(events, "rival", state).map(({ type }) => type)).not.toContain("playerMoved");
  });

  it("takes only what the rival has, and says nothing of an empty pocket", () => {
    const poor = roll(past({ shadow: 2 }, { energy: 1 }), "warden", 2);
    expect(eventsOfType(poor.events, "pocketPicked")).toMatchObject([{ energy: 1 }]);
    const broke = roll(past({ shadow: 2 }, { energy: 0 }), "warden", 2);
    expect(eventsOfType(broke.events, "pocketPicked")).toEqual([]);
  });

  it("needs him unseen and reaching the rival, and armour keeps him off", () => {
    expect(eventsOfType(roll(past({}), "warden", 4).events, "pocketPicked")).toEqual([]);
    expect(eventsOfType(roll(past({ shadow: 2 }), "warden", 1).events, "pocketPicked")).toEqual([]);
    const armoured = past({ shadow: 2 }, { spectralArmour: 2 });
    expect(eventsOfType(roll(armoured, "warden", 4).events, "pocketPicked")).toEqual([]);
  });
});

describe("Face Theft", () => {
  it("takes an opponent's ability into a slot, charged", () => {
    const { state, events } = activate(readyAbility(duel(), "warden"), "warden", { targetId: "rival" });
    expect(shadowOf(state).stolen).toEqual(["timeWarp"]);
    expect(eventsOfType(events, "faceStolen")).toHaveLength(1);
    expect(playerOf(state, "rival").ability).toBe("timeWarp");
  });

  it(`holds at most ${STOLEN_SLOTS}`, () => {
    const full = warden(readyAbility(duel(), "warden"), { stolen: ["timeWarp", "timeWarp"] });
    expectRuleError(() => activate(full, "warden", { targetId: "rival" }), "STOLEN_SLOTS_FULL");
  });

  it("fires a stolen ability as his own, once a turn, and the slot empties", () => {
    const start = warden(duel(), { stolen: ["timeWarp"] });
    const { state } = send(start, {
      type: "useStolenAbility",
      playerId: "warden",
      slot: 0,
      power: "halt",
      targetId: "rival",
    });
    expect(playerOf(state, "rival").skipTurns).toBeGreaterThan(0);
    expect(shadowOf(state).stolen).toEqual([]);
    // Time Warp's held charge belongs to Cronos: the Warden keeps charging.
    expect(playerOf(state, "warden").chargeHeld).toBe(0);
    const twice = warden(duel(), { stolen: ["timeWarp", "timeWarp"], stoleThisTurn: true });
    expectRuleError(
      () => send(twice, { type: "useStolenAbility", playerId: "warden", slot: 0, power: "halt", targetId: "rival" }),
      "STOLEN_ALREADY_USED",
    );
  });

  it("fuses two alike: both go off at once", () => {
    const start = warden(duel(), { stolen: ["timeWarp", "timeWarp"] });
    const single = send(start, {
      type: "useStolenAbility",
      playerId: "warden",
      slot: 0,
      power: "halt",
      targetId: "rival",
    }).state;
    const fused = send(start, {
      type: "useStolenAbility",
      playerId: "warden",
      slot: 0,
      fuse: true,
      power: "halt",
      targetId: "rival",
    }).state;
    expect(playerOf(fused, "rival").skipTurns).toBe(2 * playerOf(single, "rival").skipTurns);
    expect(shadowOf(fused).stolen).toEqual([]);
    expectRuleError(
      () =>
        send(warden(duel(), { stolen: ["timeWarp"] }), {
          type: "useStolenAbility",
          playerId: "warden",
          slot: 0,
          fuse: true,
        }),
      "CANNOT_FUSE",
    );
  });
});

describe("the Shadow Warden's cards", () => {
  it(`Silent Step: +${SILENT_STEP_CHARGE} charge and a round unseen; already unseen, a ${SILENT_STEP_WALK}-tile walk`, () => {
    const { state } = play(holding(duel(), "silentStep"), "warden", "c0");
    expect(playerOf(state, "warden").abilityCharge).toBe(1 + SILENT_STEP_CHARGE);
    expect(shadowOf(state).shadow).toBe(1);
    const hidden = warden(withPlayer(holding(duel(), "silentStep"), "warden", { position: 10 }), { shadow: 2 });
    expect(playerOf(play(hidden, "warden", "c0").state, "warden").position).toBe(10 + SILENT_STEP_WALK);
  });

  it(`Ghost Trap: ${GHOST_TRAPS} traps within ${GHOST_RANGE} ahead; one robs a card and ${GHOST_ENERGY} energy`, () => {
    const start = withPlayer(holding(duel(), "ghostTrap"), "warden", { position: 10 });
    const { state } = play(start, "warden", "c0");
    expect(state.specters).toHaveLength(GHOST_TRAPS);
    for (const { tile } of state.specters) expect(tile - 10).toBeLessThanOrEqual(GHOST_RANGE);

    const trapped: GameState = withPlayers(
      onTurnOf({ ...duel(), specters: [{ tile: 3, kind: "shadow", owner: "warden" }] }, "rival"),
      {
        rival: { position: 1, energy: 5, hand: cards("windStep") },
        warden: { energy: 0, hand: [] },
      },
    );
    const after = roll(trapped, "rival", 4).state;
    expect(after.specters).toEqual([]);
    expect(playerOf(after, "rival")).toMatchObject({ energy: 5 - GHOST_ENERGY, hand: [] });
    expect(playerOf(after, "warden").energy).toBe(GHOST_ENERGY);
    expect(playerOf(after, "warden").hand).toHaveLength(1);
  });

  it("Hollow Clone: his decoy walks its own die after his roll, and an aimed card spends itself on it", () => {
    const start = withPlayer(holding(duel(), "hollowClone"), "warden", { position: 10 });
    const cloned = play(start, "warden", "c0").state;
    expect(shadowOf(cloned).clone).toBe(10);
    const rolled = send(cloned, { type: "rollDice", playerId: "warden" }, [2, 5]).state;
    expect(playerOf(rolled, "warden").position).toBe(12);
    expect(shadowOf(rolled).clone).toBe(15);

    const aimed = withPlayer(rolled, "rival", { hand: [card("arcaneBlast")], energy: 10 });
    const { state, events } = play(aimed, "rival", "test:arcaneBlast", { targetId: "warden" });
    expect(eventsOfType(events, "cloneShattered")).toHaveLength(1);
    expect(shadowOf(state).clone).toBeNull();
    expect(playerOf(state, "warden").position).toBe(12);
    expect(isUnseen(playerOf(state, "warden"))).toBe(false);
  });

  it("Hollow Mirror: the next stolen ability stays in its slot", () => {
    const start = warden(holding(duel(), "hollowMirror"), { stolen: ["timeWarp"] });
    const mirrored = play(start, "warden", "c0").state;
    const { state } = send(mirrored, {
      type: "useStolenAbility",
      playerId: "warden",
      slot: 0,
      power: "halt",
      targetId: "rival",
    });
    expect(shadowOf(state).stolen).toEqual(["timeWarp"]);
    expectRuleError(() => play(holding(duel(), "hollowMirror"), "warden", "c0"), "NO_STOLEN_ABILITY");
  });

  it(`Faceless Eclipse: ${ECLIPSE_ROUNDS} rounds unseen, charge emptied, cards and energy taken, a trap ahead of each`, () => {
    const start = withPlayers(holding(trio(), "facelessEclipse"), {
      warden: { energy: 5, position: 5 },
      rival: { position: 30, abilityCharge: 3, energy: 4, hand: cards("windStep", "luckyCharm", "oracleEye") },
      akane: { position: 50, abilityCharge: 2, energy: 1, hand: [] },
    });
    const { state } = play(start, "warden", "c0");
    expect(shadowOf(state).shadow).toBe(ECLIPSE_ROUNDS);
    expect(playerOf(state, "rival")).toMatchObject({ abilityCharge: 0, energy: 4 - ECLIPSE_ENERGY });
    expect(playerOf(state, "rival").hand).toHaveLength(3 - ECLIPSE_CARDS);
    expect(playerOf(state, "akane")).toMatchObject({ abilityCharge: 0, energy: 0 });
    expect(state.specters.filter((specter) => specter.kind === "eclipse").map((s) => s.tile)).toEqual([32, 52]);

    const caught = roll(onTurnOf(state, "rival"), "rival", 2).state;
    expect(playerOf(caught, "rival").skipTurns).toBe(1);
  });
});
