import { HIDDEN, hiddenCard } from "@/game/domain/core/hidden";
import { describe, expect, it } from "vitest";
import { CLASSIC_BOARD } from "@/game/domain/board/presets";
import { createGame } from "@/game/domain/core/engine";
import type { GameEvent } from "@/game/domain/core/events";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import { cardsLeftThisTurn, createInitialView, type MatchView } from "./matchView";
import { eventToSteps, updateSteps } from "./playback";
import { itemAt } from "@/features/shared/collections/items";

const initial = () => createInitialView(createGame(CLASSIC_BOARD, [{ id: "p1", name: "Aria" }], { seed: 1 }));

/** The view after every step of an event, from a view an earlier replay must have produced. */
function replay(view: MatchView | undefined, event: GameEvent): MatchView[] {
  if (!view) throw new Error("No view to replay from");
  const views: MatchView[] = [];
  for (const step of eventToSteps(event, DEFAULT_TIMINGS)) views.push((view = step.apply(view)));
  return views;
}

describe("playback of rule events", () => {
  it("plays on when a rival's card came face down, taking no energy for it", () => {
    const view = initial();
    const after = replay(view, {
      type: "cardPlayed",
      playerId: "p1",
      card: hiddenCard(0),
      targetId: null,
      value: null,
    }).at(-1);
    expect(after?.players[0]?.energy).toBe(view.players[0]?.energy);
  });

  it("shows a hidden trap on its tile, then throws the player back", () => {
    const [reveal, thrown] = replay(initial(), { type: "hiddenTrapSprung", playerId: "p1", tile: 9, to: 4 });
    expect(reveal?.effect).toMatchObject({ kind: "hiddenTrap", from: 9, to: 4 });
    expect(thrown?.players[0]?.position).toBe(4);
  });

  it("announces a charged ability", () => {
    const [shown] = replay(initial(), { type: "abilityReady", playerId: "p1", ability: "doubleCast" });
    expect(shown?.effect).toMatchObject({ kind: "abilityReady", ability: { id: "doubleCast" } });
    expect(shown?.players[0]?.abilityCharge).toBe(3);
  });

  it("spends a used ability, in effect for the turn unless it's reactive", () => {
    const [wind] = replay(initial(), { type: "abilityUsed", playerId: "p1", ability: "doubleCast" });
    expect(wind?.effect).toMatchObject({ kind: "abilityUsed", ability: { id: "doubleCast" } });
    expect(wind?.players[0]).toMatchObject({ abilityCharge: 0 });
    expect(wind?.abilityInUse).toBe("doubleCast");

    const [ward] = replay(initial(), { type: "abilityUsed", playerId: "p1", ability: "theVoid" });
    expect(ward?.abilityInUse).toBeNull();
  });

  it("plays a Dormant Fury move as a lightning dash: launch and strike, a blur of tiles, then arrival", () => {
    const steps = eventToSteps({ type: "playerMoved", playerId: "p1", path: [2, 3, 4], dash: true }, DEFAULT_TIMINGS);
    expect(steps.map((step) => step.durationMs)).toEqual([
      DEFAULT_TIMINGS.dashLaunchMs + DEFAULT_TIMINGS.dashStrikeMs,
      DEFAULT_TIMINGS.dashStepMs,
      DEFAULT_TIMINGS.dashStepMs,
      DEFAULT_TIMINGS.dashStepMs,
      DEFAULT_TIMINGS.dashArriveMs,
    ]);
    const views = replay(initial(), { type: "playerMoved", playerId: "p1", path: [2, 3, 4], dash: true });
    expect(views[0]?.fx.dash).toMatchObject({ playerId: "p1", path: [1, 2, 3, 4], arrived: false });
    expect(views.at(-1)?.fx.dash?.arrived).toBe(true);
    expect(views.at(-1)?.players[0]?.position).toBe(4);
  });

  it("acts a trample out: Bjorn shoves, the victim flies back, then he runs on from there", () => {
    const [shoving, flying, over] = replay(initial(), {
      type: "playerTrampled",
      playerId: "p1",
      by: "wolf",
      tile: 9,
      path: [8, 7, 6],
      seated: false,
    });
    expect(shoving?.fx.trample).toMatchObject({
      by: "wolf",
      victim: "p1",
      tile: 9,
      phase: "shove",
    });
    expect(shoving?.players[0]?.position).toBe(1);
    expect(flying?.fx.trample?.phase).toBe("flying");
    expect(flying?.players[0]?.position).toBe(6);
    expect(flying?.effect).toMatchObject({ kind: "trampled", count: 3 });
    expect(over?.fx.trample?.phase).toBe("over");
    const [runOn] = replay(over && { ...over, players: over.players.map((p) => ({ ...p, id: "wolf" })) }, {
      type: "playerMoved",
      playerId: "wolf",
      path: [10],
    });
    expect(runOn?.fx.trample).toBeNull();
  });

  it("gets a trampled player up off their chair before the shove", () => {
    const event = { type: "playerTrampled", playerId: "p1", by: "wolf", tile: 9, path: [8], seated: true } as const;
    const steps = eventToSteps(event, DEFAULT_TIMINGS);
    expect(steps[0]?.durationMs).toBe(DEFAULT_TIMINGS.trampleRiseMs);
    const [rising, shoving] = replay(initial(), event);
    expect(rising?.fx.trample?.phase).toBe("rise");
    expect(shoving?.fx.trample).toMatchObject({ id: rising?.fx.trample?.id, phase: "shove" });
  });

  it("shows what Untamed shrugs off as blocked, not as armour", () => {
    const untamed: MatchView = {
      ...initial(),
      players: initial().players.map((p) => ({ ...p, untamed: 2 })),
    };
    const [held] = replay(untamed, {
      type: "armourHeld",
      playerId: "p1",
      tile: 8,
    });
    expect(held?.effect).toMatchObject({
      kind: "trapBlocked",
      ward: { kind: "untamed" },
    });
  });

  it("holds a ward prompt until the player answers", () => {
    const [asking] = replay(initial(), { type: "wardOffered", playerId: "p1", tile: 8, threat: "trap" });
    expect(asking?.pendingWard).toEqual({ playerId: "p1", tile: 8, threat: "trap" });
  });

  it("drops the shield when it blocks a trap, but not when the ability does", () => {
    const shielded: MatchView = { ...initial(), players: initial().players.map((p) => ({ ...p, shielded: true })) };
    const [byShield] = replay(shielded, { type: "trapBlocked", playerId: "p1", tile: 8, ward: "shield", hidden: true });
    expect(byShield?.players[0]?.shielded).toBe(false);
    expect(byShield?.effect?.ward).toEqual({ kind: "shield", hidden: true });

    const [byAbility] = replay(shielded, {
      type: "trapBlocked",
      playerId: "p1",
      tile: 8,
      ward: "ability",
      hidden: false,
    });
    expect(byAbility?.players[0]?.shielded).toBe(true);
  });

  it("flies an Arrow Rain volley at its targets, then leaves arrows in the tiles it pins until freed", () => {
    const [flying, landed] = replay(initial(), {
      type: "arrowsLoosed",
      playerId: "p1",
      targets: [5, 9],
      pinned: [5, 9],
      hidden: [9],
    });
    expect(flying?.fx.volley).toMatchObject({ id: 1, playerId: "p1", from: 1, targets: [5, 9] });
    expect(flying?.pinnedTraps).toEqual([]);
    expect(landed?.pinnedTraps).toEqual([5, 9]);
    const [freed] = replay(landed, { type: "trapUnpinned", tile: 5 });
    expect(freed?.pinnedTraps).toEqual([9]);
  });

  it("throws Card Gamble's die, shows the verdict, then moves each stolen card into the taker's hand", () => {
    const [rolling, verdict] = replay(initial(), { type: "gambleRolled", playerId: "p1", value: 5, won: true });
    expect(rolling).toMatchObject({ isRolling: true, roll: { dice: [5] } });
    expect(verdict).toMatchObject({ isRolling: false, effect: { kind: "gamble", gamble: { value: 5, won: true } } });

    const card = { uid: "p2:0", cardId: "windStep" as const };
    const table = {
      ...initial(),
      players: [...initial().players, { ...itemAt(initial().players, 0), id: "p2", hand: [card] }],
    };
    const steps = replay(table, { type: "cardsStolen", playerId: "p1", from: "p2", cards: [card], discarded: [] });
    expect(steps[0]?.fx.drawing?.card).toEqual(card);
    expect(steps[0]?.players[1]?.hand).toEqual([]);
    expect(steps[1]?.players[0]?.hand).toContainEqual(card);
  });

  it("leaves a soul where someone fell, and raises it into a skeleton", () => {
    const [fallen] = replay(initial(), { type: "soulReleased", playerId: "p1", tile: 6 });
    expect(fallen?.souls).toEqual([{ tile: 6, of: "p1" }]);
    const bones = { id: "d1", owner: "p1", tile: 6, of: "p1" };
    const raised = replay(
      { ...initial(), souls: [{ tile: 6, of: "p1" }] },
      { type: "deadRaised", playerId: "p1", dead: [bones] },
    );
    expect(raised[0]?.fx.dead).toMatchObject({ act: "rise", ids: ["d1"] });
    expect(raised.at(-1)).toMatchObject({ souls: [], dead: [bones] });
  });

  it("spins a duel's dice before telling who won", () => {
    const bones = { id: "d1", owner: "p2", tile: 1, of: "p1" };
    const table = { ...initial(), dead: [bones] };
    const duel = { playerId: "p1", owner: "p2", deadId: "d1", tile: 1, dice: [5, 2], won: true } as const;
    const steps = replay(table, { type: "deadDuel", ...duel });
    const told = steps.flatMap(({ effect }) => (effect?.undead ? [effect.undead] : []));
    expect(told[0]).toMatchObject({ act: "deadDuel", dice: [5, 2] });
    expect(told.map(({ won }) => won).slice(0, 2)).toEqual([undefined, true]);
    expect(steps.at(-1)?.fx.dead).toMatchObject({ act: "duel" });
    const lost = replay(table, { type: "deadDuel", ...duel, dice: [2, 2], won: false });
    expect(lost.at(-1)?.fx.dead).toBeNull();
  });

  it("goes over to the Necromancer as his Colossus falls apart or his Night ends, on someone else's heels", () => {
    for (const type of ["colossusFell", "nightOfDeadEnded"] as const) {
      const views = replay(initial(), { type, playerId: "p1" });
      const telling = views.findIndex((view) => view.effect?.undead?.act === type);
      expect(views.slice(0, telling + 1).every((view) => view.movingPlayerId === "p1")).toBe(true);
      expect(views.at(-1)?.movingPlayerId).toBeNull();
    }
  });

  it("sets a frog alight, moves it as it flees, and takes the fire off it or the frog off the board", () => {
    const frog = { id: "f", kind: "frog", owner: "p1", form: "grown", tile: 9, roundsLeft: 3, eaten: [], alight: null };
    const pond = { ...initial(), beasts: [frog as MatchView["beasts"][number]] };
    const lit = replay(pond, { type: "frogIgnited", owner: "p1", beastId: "f", tile: 9, fire: "black" });
    expect(lit.at(-1)?.beasts).toMatchObject([{ tile: 9, alight: { fire: "black" } }]);
    const fled = replay(lit.at(-1), { type: "frogFled", owner: "p1", beastId: "f", from: 9, to: 4 });
    expect(fled.map(({ fx }) => fx.glance?.tile)).toEqual([9, 9, 4, undefined]);
    expect(fled.at(-1)).toMatchObject({ beasts: [{ tile: 4 }], fx: { beast: { act: "flee" } } });

    const before = fled.at(-1)?.players[0]?.energy ?? 0;
    const doused = replay(fled.at(-1), { type: "frogsDoused", playerId: "p1", beastIds: ["f"], energy: 1 });
    expect(doused[0]).toMatchObject({ fx: { conjuring: { playerId: "p1", clip: "cast" } } });
    expect(doused.at(-1)).toMatchObject({ beasts: [{ alight: null }], players: [{ energy: before - 1 }] });
    expect(doused.at(-1)?.fx).toMatchObject({ glance: null, conjuring: null });

    const burnt = replay(fled.at(-1), { type: "beastLeft", owner: "p1", beastId: "f", beast: "frog", burnt: true });
    expect(burnt[0]).toMatchObject({ fx: { beast: { act: "ash" }, glance: { tile: 4 } } });
    expect(burnt.at(-1)).toMatchObject({ beasts: [], fx: { glance: null } });
  });

  it("puts written seals on the board with their kinds hidden, and breaks one open with its banner", () => {
    const [written] = replay(initial(), { type: "sealsWritten", playerId: "p1", tiles: [3, 9] });
    expect(written?.seals).toEqual([3, 9].map((tile) => ({ tile, owner: "p1", kind: HIDDEN })));
    const [broken] = replay(written, { type: "sealBroken", playerId: "p2", owner: "p1", tile: 3, kind: "ash" });
    expect(broken?.seals.map((seal) => seal.tile)).toEqual([9]);
    expect(broken?.effect).toMatchObject({ kind: "seal", seal: { kind: "ash" } });
  });

  it("shows shadow traps as they're planted, and drops them when struck", () => {
    const [planted] = replay(initial(), { type: "spectersSummoned", playerId: "p1", kind: "shadow", tiles: [4, 8] });
    expect(planted?.specters).toEqual([
      { tile: 4, owner: "p1", kind: "shadow" },
      { tile: 8, owner: "p1", kind: "shadow" },
    ]);
    const [struck] = replay(planted, {
      type: "specterStruck",
      playerId: "p2",
      owner: "p1",
      tile: 8,
      kind: "shadow",
      energyTaken: 3,
      chargeGained: 0,
    });
    expect(struck?.specters).toEqual([{ tile: 4, owner: "p1", kind: "shadow" }]);
    expect(struck?.effect).toMatchObject({ kind: "specter", specter: { kind: "shadow", energyTaken: 3 } });
  });

  it("keeps the flooded tiles once the water has rolled over them", () => {
    const [, settled] = replay(initial(), {
      type: "tilesFlooded",
      playerId: "p1",
      tiles: [5, 6],
      cleansed: [],
      energy: 0,
    });
    expect(settled?.floodedTiles).toEqual([5, 6]);
  });

  it("counts a lost turn as soon as the player lands on it, so they sit down while still in view", () => {
    const [shown] = replay(initial(), { type: "skipTurnGained", playerId: "p1", tile: 9 });
    expect(shown?.effect).toMatchObject({ kind: "skipTurn", from: 9 });
    expect(shown?.players[0]?.skipTurns).toBe(1);
  });

  it("streams the fairy's snow to each tile she enchants in turn, each blooming as its snow lands", () => {
    const steps = eventToSteps({ type: "tilesEnchanted", playerId: "p1", tiles: [9, 14] }, DEFAULT_TIMINGS);
    expect(steps.map((step) => step.durationMs)).toEqual([
      DEFAULT_TIMINGS.frostStreamMs,
      DEFAULT_TIMINGS.frostStreamMs,
      DEFAULT_TIMINGS.noticeMs,
    ]);
    const [first, second, over] = replay(initial(), { type: "tilesEnchanted", playerId: "p1", tiles: [9, 14] });
    expect(first?.fx.frostStream).toMatchObject({ tile: 9 });
    expect(first?.enchantedTiles).toEqual([]);
    expect(second?.fx.frostStream).toMatchObject({ tile: 14 });
    expect(second?.enchantedTiles.map(({ tile }) => tile)).toEqual([9]);
    expect(over?.fx.frostStream).toBeNull();
    expect(over?.enchantedTiles.map(({ tile }) => tile)).toEqual([9, 14]);
  });

  it("holds on the fairy hopping on her own snow, longer than on someone stuck in it", () => {
    const stirred = (playerId: string) =>
      eventToSteps(
        {
          type: "enchantmentStirred",
          playerId,
          owner: "p1",
          tile: 9,
          frozen: playerId === "p1" ? 0 : 2,
          charged: true,
        },
        DEFAULT_TIMINGS,
      )[0]?.durationMs;
    expect(stirred("p1")).toBe(DEFAULT_TIMINGS.snowHopMs);
    expect(stirred("p2")).toBe(DEFAULT_TIMINGS.noticeMs);
  });

  it("counts cards left in the turn, two once Double Cast is used", () => {
    expect(cardsLeftThisTurn(initial())).toBe(1);
    const doubled: MatchView = { ...initial(), abilityInUse: "doubleCast" };
    expect(cardsLeftThisTurn(doubled)).toBe(2);
    expect(cardsLeftThisTurn({ ...doubled, cardsPlayedThisTurn: 1 })).toBe(1);
  });
});

describe("turn pacing", () => {
  const game = createGame(CLASSIC_BOARD, [{ id: "p1", name: "Aria" }], { seed: 1 });
  const durations = (events: GameEvent[]) => updateSteps(events, game, DEFAULT_TIMINGS).map((step) => step.durationMs);
  const walk: GameEvent = { type: "playerMoved", playerId: "p1", path: [2, 3] };
  const handOn: GameEvent = { type: "turnChanged", playerId: "p1" };

  it("hands the turn on sooner straight after a plain walk", () => {
    expect(durations([walk, handOn])).toContain(DEFAULT_TIMINGS.settledHandoffMs);
    expect(durations([walk, handOn])).not.toContain(DEFAULT_TIMINGS.turnHandoffMs);
  });

  it("keeps the full beat after anything else", () => {
    const notice: GameEvent = { type: "extraTurnGranted", playerId: "p1", tile: 3 };
    expect(durations([walk, notice, handOn])).toContain(DEFAULT_TIMINGS.turnHandoffMs);
  });

  it("goes over to whoever is moved on another's turn before they set off, one after the other", () => {
    const state = createGame(
      CLASSIC_BOARD,
      [
        { id: "p1", name: "Aria" },
        { id: "p2", name: "Bento" },
        { id: "p3", name: "Caio" },
      ],
      { seed: 1 },
    );
    const steps = updateSteps(
      [
        { type: "crimsonBallDanced", playerId: "p1", dance: [] },
        { type: "playerPushed", playerId: "p2", by: "p1", path: [3] },
        { type: "playerPushed", playerId: "p3", by: "p1", path: [4] },
        { type: "playerMoved", playerId: "p2", path: [5] },
        { type: "crimsonBallEnded", playerId: "p1" },
      ],
      state,
      DEFAULT_TIMINGS,
    );
    let view = createInitialView(state);
    const watched = steps.map((step) => (view = step.apply(view)).movingPlayerId);
    expect(watched.slice(1)).toEqual(["p2", "p2", "p3", "p3", "p2", "p2", "p1", null]);
  });
});
