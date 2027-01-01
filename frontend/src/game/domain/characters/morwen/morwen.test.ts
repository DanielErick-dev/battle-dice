import { describe, expect, it } from "vitest";
import type { BoardDefinition } from "../../board/board";
import type { CardId } from "../../cards/catalog";
import type { GameState, Player } from "../../core/state";
import {
  activate,
  card,
  cards,
  eventsOfType,
  expectRuleError,
  hasEvent,
  newGame,
  onTurnOf,
  play,
  playerOf,
  readyAbility,
  roll,
  send,
  withPlayers,
  withTileEffect,
} from "../../testing";
import { DOUSE_COST, FROG_FOOD, FROG_ROUNDS, freeLilies, lilyTiles } from "./frog";
import { WOLF_FOOD } from "./wolf";
import { NO_MORWEN, type Beast, type Frog, type OmenAnswer, type Spider, type Wolf } from "./types";

const BOARD: BoardDefinition = {
  size: 100,
  effects: {
    12: { kind: "trap", to: 8, curse: "drain" },
    14: { kind: "curse", curse: "drain" },
    16: { kind: "skipTurn" },
    44: { kind: "portal", to: 52, realm: "infernal" },
    46: { kind: "portal", to: 58, realm: "celestial" },
    48: { kind: "portal", to: 54 },
    70: { kind: "card" },
  },
};

type Patches = Record<string, Partial<Player>>;

function table(patches: Patches = {}, beasts: Beast[] = [], others = ["ana", "bia"]): GameState {
  const seats = Object.fromEntries(others.map((id) => [id, null]));
  const start = newGame(BOARD, { morwen: "beastCall", ...seats });
  const spots: Patches = { morwen: { position: 5, energy: 8 }, ana: { position: 50 }, bia: { position: 30 } };
  const laid = withPlayers(
    { ...start, hiddenTraps: [], beasts },
    Object.fromEntries(start.players.map(({ id }) => [id, { hand: [], energy: 8, ...spots[id], ...patches[id] }])),
  );
  return readyAbility(laid, "morwen");
}
const duel = (patches: Patches = {}, beasts: Beast[] = []) => table(patches, beasts, ["ana"]);

const wolf = (patch: Partial<Wolf> = {}): Wolf => ({
  id: "wolf",
  kind: "wolf",
  owner: "morwen",
  form: "grown",
  prey: "ana",
  rounds: { ana: 1 },
  fed: false,
  roundsLeft: null,
  ...patch,
});
const spider = (patch: Partial<Spider> = {}): Spider => ({
  id: "spider",
  kind: "spider",
  owner: "morwen",
  targets: ["ana", "bia"],
  roundsLeft: 4,
  calm: 0,
  stirred: false,
  yanked: false,
  spots: { ana: 52, bia: 50 },
  cub: null,
  ...patch,
});
const frog = (patch: Partial<Frog> = {}): Frog => ({
  id: "frog",
  kind: "frog",
  owner: "morwen",
  form: "grown",
  tile: 60,
  roundsLeft: 4,
  eaten: [],
  alight: null,
  ...patch,
});

const at = (state: GameState, id: string) => playerOf(state, id).position;
const answer = (state: GameState, playerId: string, omen: OmenAnswer) =>
  send(state, { type: "answerOmen", playerId, ...omen });
const wolfOf = (state: GameState) => state.beasts.find((beast): beast is Wolf => beast.kind === "wolf");

describe("the call", () => {
  it("only answers from the main path", () => {
    const { finishTile, tiles } = table().board;
    const heaven = tiles.find(({ track }) => track?.realm === "celestial")?.id ?? finishTile;
    expectRuleError(
      () => activate(table({ morwen: { position: heaven } }), "morwen", { beast: "wolf" }),
      "BEASTS_STAY_OUT",
    );
  });

  it("asks which beast", () => expectRuleError(() => activate(table(), "morwen"), "INVALID_BEAST"));

  it("adds another of a kind already out", () => {
    const { state } = activate(table({}, [wolf()]), "morwen", { beast: "wolf" });
    expect(state.beasts.map(({ kind }) => kind)).toEqual(["wolf", "wolf"]);
  });
});

describe("the wolf", () => {
  it("bites the leader as it arrives, the first of its rounds", () => {
    const { state, events } = activate(table(), "morwen", { beast: "wolf" });
    expect(at(state, "ana")).toBe(46);
    expect(eventsOfType(events, "wolfSummoned")).toMatchObject([{ preyId: "ana", tile: 6 }]);
    expect(eventsOfType(events, "wolfBit")).toMatchObject([{ playerId: "ana", round: 1 }]);
    expect(wolfOf(state)).toMatchObject({ rounds: { ana: 1 } });
  });

  it("where it drops them, the tile does nothing", () => {
    const { state } = activate(table({ ana: { position: 48 } }), "morwen", { beast: "wolf" });
    expect(playerOf(state, "ana")).toMatchObject({ position: 44, realmEntry: null });
  });

  it("waits for the leader's turn to end", () => {
    const { state, events } = roll(onTurnOf(table({}, [wolf()]), "ana"), "ana", 3);
    expect(at(state, "ana")).toBe(49);
    expect(eventsOfType(events, "wolfBit")).toMatchObject([{ playerId: "ana", round: 2 }]);
  });

  it("leaves after its fourth round on the same leader", () => {
    const { state, events } = roll(onTurnOf(table({}, [wolf({ rounds: { ana: 3 } })]), "ana"), "ana", 3);
    expect(state.beasts).toEqual([]);
    expect(eventsOfType(events, "beastLeft")).toMatchObject([{ beastId: "wolf" }]);
  });

  it("fed, it lets the round go by, and that round counts", () => {
    const fed = send(onTurnOf(table({}, [wolf()]), "ana"), { type: "feedBeast", playerId: "ana", beastId: "wolf" });
    expect(playerOf(fed.state, "ana").energy).toBe(8 - WOLF_FOOD);
    expectRuleError(() => send(fed.state, { type: "feedBeast", playerId: "ana", beastId: "wolf" }), "NOT_HUNGRY");
    const { state, events } = roll(fed.state, "ana", 3);
    expect(at(state, "ana")).toBe(53);
    expect(hasEvent(events, "wolfSated")).toBe(true);
    expect(wolfOf(state)).toMatchObject({ rounds: { ana: 2 }, fed: false });
  });

  it("can't be fed without the energy", () => {
    const poor = onTurnOf(table({ ana: { position: 50, energy: 3 } }, [wolf()]), "ana");
    expectRuleError(() => send(poor, { type: "feedBeast", playerId: "ana", beastId: "wolf" }), "NOT_ENOUGH_ENERGY");
  });

  it("turns to a new leader, remembering the rounds on the old one", () => {
    const start = table({ bia: { position: 49 } }, [wolf({ rounds: { ana: 2 } })]);
    const { state, events } = roll(onTurnOf(start, "bia"), "bia", 4);
    expect(at(state, "bia")).toBe(53);
    expect(hasEvent(events, "wolfBit")).toBe(false);
    expect(wolfOf(state)).toMatchObject({ prey: "bia", rounds: { ana: 2 } });
  });

  it("never goes after a teammate", () => {
    const team = table({ morwen: { position: 5, team: 0 }, ana: { position: 50, team: 0 }, bia: { team: 1 } });
    const { state } = activate(team, "morwen", { beast: "wolf" });
    expect(at(state, "ana")).toBe(50);
    expect(wolfOf(state)?.prey).toBe("bia");
  });

  it("is shrugged off by the protected, its round spent", () => {
    const { state, events } = roll(
      onTurnOf(table({ ana: { position: 50, divineAegis: 3 } }, [wolf()]), "ana"),
      "ana",
      3,
    );
    expect(at(state, "ana")).toBe(53);
    expect(hasEvent(events, "wolfRepelled")).toBe(true);
    expect(wolfOf(state)).toMatchObject({ rounds: { ana: 2 } });
  });

  it("is punched away by a Susanoo even on its last round, and only bites once it is gone", () => {
    const kage = { position: 50, ability: "ocularAwakening", spectralArmour: 1 } as const;
    const first = roll(onTurnOf(table({ ana: kage }, [wolf()]), "ana"), "ana", 3);
    expect(at(first.state, "ana")).toBe(53);
    expect(playerOf(first.state, "ana").spectralArmour).toBe(0);
    expect(eventsOfType(first.events, "wolfRepelled")).toMatchObject([{ playerId: "ana", ward: "susanoo" }]);
    expect(wolfOf(first.state)).toMatchObject({ prey: "ana" });
    const next = roll(onTurnOf(first.state, "ana"), "ana", 2);
    expect(at(next.state, "ana")).toBe(55 - 4);
    expect(hasEvent(next.events, "wolfBit")).toBe(true);
  });

  it.each([44, 46])("keeps its prey out of the realm portal on %i", (tile) => {
    const { state, events } = roll(onTurnOf(table({ ana: { position: tile - 1 } }, [wolf()]), "ana"), "ana", 1);
    expect(eventsOfType(events, "portalBarred")).toMatchObject([{ tile, beast: "wolf" }]);
    expect(at(state, "ana")).toBe(tile - 4);
  });

  it("bars the Mystic Gate to a realm portal and the Firmament Portal, before they are spent", () => {
    const hunted = (id: CardId, position: number, patch: Partial<Player> = {}) =>
      play(onTurnOf(table({ ana: { position, hand: [card(id)], ...patch } }, [wolf()]), "ana"), "ana", `test:${id}`);
    expectRuleError(() => hunted("mysticGate", 40), "CAUGHT_IN_WEB");
    expect(at(hunted("mysticGate", 46).state, "ana")).toBe(54);
    expectRuleError(() => hunted("firmamentPortal", 40, { ability: "seraphielBlessing" }), "CAUGHT_IN_WEB");
  });

  it("the Inversion's portals are barred as the others are", () => {
    const inversion = { owner: "bia", turnsLeft: 3 };
    const corrupted = { ...table({ ana: { position: 45 } }, [wolf()]), inversion };
    const { state, events } = roll(onTurnOf(corrupted, "ana"), "ana", 1);
    expect(eventsOfType(events, "portalBarred")).toMatchObject([{ tile: 46, beast: "wolf" }]);
    expect(at(state, "ana")).toBe(46 - 4);
  });

  it("leaves the shortcut portal open", () => {
    const { state } = roll(onTurnOf(table({ ana: { position: 47 } }, [wolf()]), "ana"), "ana", 1);
    expect(at(state, "ana")).toBe(54 - 4);
  });

  it("two of them bite the same leader, even if the first bite costs the lead", () => {
    const pack = [wolf(), wolf({ id: "twin", form: "twin", roundsLeft: 2, rounds: {} })];
    const { events } = roll(onTurnOf(table({ bia: { position: 49 } }, pack), "ana"), "ana", 1);
    expect(eventsOfType(events, "wolfBit").map(({ beastId }) => beastId)).toEqual(["wolf", "twin"]);
  });

  it("bites after a lost turn too, only once", () => {
    const { state, events } = roll(table({ ana: { position: 50, skipTurns: 1 } }, [wolf()]), "morwen", 1);
    expect(eventsOfType(events, "wolfBit")).toHaveLength(1);
    expect(at(state, "ana")).toBe(46);
  });

  it("bites once per imprisonment, as it ends, however many turns it takes", () => {
    let state = table({ ana: { position: 50, skipTurns: 3 } }, [wolf()]);
    const bitten: number[] = [];
    for (let turn = 1; turn <= 3; turn++) {
      const missed = roll(onTurnOf(state, "morwen"), "morwen", 1);
      bitten.push(eventsOfType(missed.events, "wolfBit").length);
      state = missed.state;
    }
    expect(bitten).toEqual([0, 0, 1]);
    expect(wolfOf(state)?.rounds).toEqual({ ana: 2 });
  });
});

describe("the spider", () => {
  const caught = (patches: Patches = {}, patch: Partial<Spider> = {}) =>
    table({ ana: { position: 52 }, bia: { position: 50 }, ...patches }, [spider(patch)]);

  it("ties two rivals within reach, the front one coming down to three tiles", () => {
    const start = table({ ana: { position: 58 }, bia: { position: 50 } });
    const { state, events } = activate(start, "morwen", { beast: "spider", targetIds: ["ana", "bia"] });
    expect([at(state, "ana"), at(state, "bia")]).toEqual([53, 50]);
    expect(eventsOfType(events, "spiderSummoned")).toMatchObject([{ targetIds: ["ana", "bia"] }]);
  });

  it("is one attack to Themis: the cast that marks Morwen is never the one judged", () => {
    const seats = table(
      { ana: { position: 52 }, bia: { position: 50 }, judge: { position: 10 } },
      [],
      ["ana", "bia", "judge"],
    );
    const judge = { ...seats.players.find(({ id }) => id === "judge")!, ability: "silentVerdict" as const };
    const start = readyAbility(
      { ...seats, players: seats.players.map((p) => (p.id === "judge" ? judge : p)) },
      "judge",
    );
    const { state, events } = activate(start, "morwen", { beast: "spider", targetIds: ["ana", "bia"] });
    expect(eventsOfType(events, "justiceMarked")).toMatchObject([{ playerId: "morwen", marks: 1 }]);
    expect(eventsOfType(events, "verdictPassed")).toEqual([]);
    expect(eventsOfType(events, "spiderSummoned")).toMatchObject([{ targetIds: ["ana", "bia"] }]);
    expect(state.players.find(({ id }) => id === "morwen")!.justiceMarks).toBe(1);
  });

  it("takes both when both can be tied, and refuses those too far apart", () => {
    const near = table({ ana: { position: 58 }, bia: { position: 50 } });
    expectRuleError(() => activate(near, "morwen", { beast: "spider", targetIds: ["ana"] }), "INVALID_TARGET");
    const pick = { beast: "spider", targetIds: ["ana", "bia"] } as const;
    expectRuleError(() => activate(table(), "morwen", pick), "INVALID_TARGET");
  });

  it("whoever moves drags the other, no tile acting on them", () => {
    const { state, events } = roll(onTurnOf(caught(), "ana"), "ana", 6);
    expect([at(state, "ana"), at(state, "bia")]).toEqual([58, 55]);
    expect(eventsOfType(events, "webTugged")).toMatchObject([{ playerId: "bia", by: "ana" }]);
  });

  it("the one behind overtaking drags the other along too", () => {
    const { state } = roll(onTurnOf(caught(), "bia"), "bia", 6);
    expect([at(state, "ana"), at(state, "bia")]).toEqual([53, 56]);
  });

  it("holds the bound out of every portal", () => {
    const start = caught({ ana: { position: 47 }, bia: { position: 46 } }, { spots: { ana: 47, bia: 46 } });
    const { state, events } = roll(onTurnOf(start, "ana"), "ana", 1);
    expect(at(state, "ana")).toBe(48);
    expect(eventsOfType(events, "portalBarred")).toMatchObject([{ beast: "spider" }]);
  });

  it("bars the Firmament Portal and the Alchemist's inverted hell, as any portal", () => {
    const winged = { ana: { position: 40, ability: "seraphielBlessing", hand: [card("firmamentPortal")] } } as const;
    const praying = onTurnOf(caught(winged, { spots: { ana: 40, bia: 50 } }), "ana");
    expectRuleError(() => play(praying, "ana", "test:firmamentPortal"), "CAUGHT_IN_WEB");

    const spots = { ana: 43, bia: 42 };
    const near = { ana: { position: 43, ability: "grandInversion" as const }, bia: { position: 42 } };
    const turned = { ...caught(near, { spots }), inversion: { owner: "ana", turnsLeft: 3 } };
    const { state, events } = roll(onTurnOf(turned, "ana"), "ana", 1);
    expect(eventsOfType(events, "portalBarred")).toMatchObject([{ tile: 44, beast: "spider" }]);
    expect(at(state, "ana")).toBe(44);
  });

  it("after two rounds with nobody going back, pulls both five back, only once", () => {
    const before = onTurnOf(caught({}, { calm: 1 }), "bia");
    const { state, events } = roll(before, "bia", 1);
    expect(eventsOfType(events, "webYanked")).toMatchObject([{ tiles: 5 }]);
    expect([at(state, "ana"), at(state, "bia")]).toEqual([47, 46]);
    expect(state.beasts).toMatchObject([{ yanked: true, roundsLeft: 3 }]);
  });

  it("someone going back starts the count again", () => {
    const start = onTurnOf(caught({ bia: { position: 50, reversedRolls: 1 } }, { calm: 1 }), "bia");
    expect(hasEvent(roll(start, "bia", 1).events, "webYanked")).toBe(false);
  });

  it("a trap sending someone back counts, even if they end the turn further on", () => {
    const start = caught(
      { ana: { position: 8 }, bia: { position: 7 } },
      { calm: 1, spots: { ana: 8, bia: 7 }, targets: ["bia", "ana"] },
    );
    const { state, events } = roll(onTurnOf(start, "bia"), "bia", 5);
    expect(at(state, "bia")).toBe(8);
    expect(hasEvent(events, "webYanked")).toBe(false);
  });

  it.each(["ana", "bia"])("%s going back, wherever they sit, takes two whole calm rounds to pull again", (who) => {
    let state = table({ ana: { position: 51 }, bia: { position: 49 } }, [spider({ spots: { ana: 51, bia: 49 } })]);
    state = withTileEffect(state, 53, { kind: "trap", to: 48 });
    const round = (steps: Record<string, number>) => {
      const seen: string[] = [];
      for (const id of ["ana", "bia", "morwen"]) {
        const { state: next, events } = roll(state, id, steps[id] ?? 1);
        seen.push(...events.map(({ type }) => type));
        state = next;
      }
      return seen.includes("webYanked");
    };
    state = roll(state, "morwen", 1).state;
    expect(round(who === "ana" ? { ana: 2 } : { ana: 1, bia: 4 })).toBe(false);
    state = withTileEffect(state, 53, { kind: "none" });
    expect(round({})).toBe(false);
    expect(round({})).toBe(true);
  });

  it("snaps when one is taken to hell", () => {
    const hell = table().board.tiles.find(({ track }) => track?.realm === "infernal")?.id ?? 0;
    const { state, events } = roll(
      caught({ ana: { position: hell, realmEntry: { portal: 44, exit: 52 } } }),
      "morwen",
      1,
    );
    expect(state.beasts).toEqual([]);
    expect(eventsOfType(events, "beastLeft")).toMatchObject([{ snapped: true }]);
  });

  it("leaves after four of her turns", () => {
    const { state } = roll(onTurnOf(caught({}, { roundsLeft: 1, yanked: true }), "bia"), "bia", 1);
    expect(state.beasts).toEqual([]);
  });

  it("one protected, it ties only the other", () => {
    const start = table({ ana: { position: 58, divineAegis: 2 }, bia: { position: 50 } });
    const { state, events } = activate(start, "morwen", { beast: "spider", targetIds: ["ana", "bia"] });
    expect(hasEvent(events, "abilityBlocked")).toBe(true);
    expect(state.beasts).toMatchObject([{ targets: ["bia"] }]);
  });

  it("alone in the web, every roll walks one less", () => {
    const { state } = activate(duel(), "morwen", { beast: "spider", targetIds: ["ana"] });
    expect(at(roll(onTurnOf(state, "ana"), "ana", 4).state, "ana")).toBe(53);
    expect(at(roll(onTurnOf(state, "ana"), "ana", 1).state, "ana")).toBe(50);
  });

  it("in a duel, a protected rival loses her the spider", () => {
    const start = duel({ ana: { position: 50, divineAegis: 2 } });
    const { state } = activate(start, "morwen", { beast: "spider", targetIds: ["ana"] });
    expect(state.beasts).toEqual([]);
    expect(playerOf(state, "morwen").abilityCharge).toBe(0);
  });
});

describe("the frogs", () => {
  it("sit every twenty tiles, every five on the training board", () => {
    expect(lilyTiles(newGame(BOARD, { a: null }).board)).toEqual([20, 40, 60, 80]);
    expect(lilyTiles(newGame({ size: 20, effects: {} }, { a: null }).board)).toEqual([5, 10, 15]);
  });

  it("come two at once, and no more than two", () => {
    const { state } = activate(table(), "morwen", { beast: "frog", frogTiles: [40, 60] });
    expect(state.beasts).toMatchObject([{ tile: 40 }, { tile: 60 }]);
    const again = { beast: "frog", frogTiles: [80] } as const;
    expectRuleError(
      () => activate(readyAbility(onTurnOf(state, "morwen"), "morwen"), "morwen", again),
      "INVALID_BEAST",
    );
    expectRuleError(() => activate(table(), "morwen", { beast: "frog", frogTiles: [41] }), "INVALID_LILY");
  });

  it("swallow whoever walks past, who misses a turn, is spat ten back and plays", () => {
    const eaten = roll(onTurnOf(duel({ ana: { position: 58 } }, [frog()]), "ana"), "ana", 5);
    expect(playerOf(eaten.state, "ana")).toMatchObject({ position: 60, skipTurns: 1 });
    expect(playerOf(eaten.state, "ana").swallowed).not.toBeNull();
    const missed = roll(eaten.state, "morwen", 1);
    expect(eventsOfType(missed.events, "turnSkipped")).toMatchObject([{ playerId: "ana" }]);
    expect(playerOf(missed.state, "ana").swallowed).not.toBeNull();
    const out = roll(missed.state, "morwen", 1);
    expect(eventsOfType(out.events, "frogSpat")).toMatchObject([{ playerId: "ana" }]);
    expect(playerOf(out.state, "ana")).toMatchObject({ position: 50, swallowed: null, skipTurns: 0 });
    expect(out.state.players[out.state.currentPlayerIndex]?.id).toBe("ana");
  });

  it("let Morwen and the untouchable by", () => {
    expect(at(roll(duel({ morwen: { position: 58 } }, [frog()]), "morwen", 5).state, "morwen")).toBe(63);
    const armoured = onTurnOf(duel({ ana: { position: 58, spectralArmour: 2 } }, [frog()]), "ana");
    expect(at(roll(armoured, "ana", 5).state, "ana")).toBe(63);
  });

  describe("met a second time", () => {
    const met = (patch: Partial<Player> = {}) =>
      roll(onTurnOf(duel({ ana: { position: 58, ...patch } }, [frog({ eaten: ["ana"] })]), "ana"), "ana", 5).state;

    it("ask for food, and once paid the walk goes on", () => {
      const asked = met();
      expect(asked.pendingOmen).toMatchObject({ kind: "toll", rest: 3, cost: FROG_FOOD });
      expectRuleError(() => roll(asked, "ana", 1), "OMEN_PENDING");
      const { state } = answer(asked, "ana", { pay: true });
      expect(playerOf(state, "ana")).toMatchObject({ position: 63, energy: 8 - FROG_FOOD, swallowed: null });
      expect(state.players[state.currentPlayerIndex]?.id).toBe("morwen");
    });

    it("swallow again whoever won't or can't pay", () => {
      expect(playerOf(answer(met(), "ana", { pay: false }).state, "ana").swallowed).not.toBeNull();
      const poor = met({ energy: FROG_FOOD - 1 });
      expect(poor.pendingOmen).toBeNull();
      expect(playerOf(poor, "ana").swallowed).not.toBeNull();
    });
  });

  it("run out together: she picks who leaves, the other stays", () => {
    const pond = [frog({ roundsLeft: 1 }), frog({ id: "other", tile: 80, roundsLeft: 1 })];
    const { state } = roll(onTurnOf(duel({}, pond), "ana"), "ana", 1);
    expect(state.pendingOmen).toMatchObject({ kind: "farewell", playerId: "morwen" });
    const after = answer(state, "morwen", { beastId: "frog" }).state;
    expect(after.beasts).toMatchObject([{ id: "other", roundsLeft: FROG_ROUNDS }]);
    expect(after.players[after.currentPlayerIndex]?.id).toBe("morwen");
  });

  describe("on fire", () => {
    const burning = (patch: Partial<Frog> = {}) => frog({ alight: { fire: "black", doomed: false }, ...patch });
    /** Kage's turn, with a frog of Morwen's on 60 and whatever `patches` say. */
    const withKage = (patches: Patches = {}, beasts: Beast[] = [frog()]) => {
      const seats = { kage: "ocularAwakening", morwen: "beastCall", ana: null } as const;
      const start = newGame(BOARD, seats);
      const spots: Patches = { kage: { position: 50 }, morwen: { position: 5 }, ana: { position: 30 } };
      const laid = withPlayers(
        { ...start, hiddenTraps: [], beasts },
        Object.fromEntries(start.players.map(({ id }) => [id, { hand: [], energy: 8, ...spots[id], ...patches[id] }])),
      );
      return readyAbility(laid, "kage");
    };
    const light = (state: GameState, ...flameTiles: number[]) => activate(state, "kage", { flameTiles });
    const ready = (state: GameState) => roll(onTurnOf(state, "ana"), "ana", 1).state;

    it("flees to the nearest free lily, spitting out whoever it held", () => {
      const inside = { position: 60, skipTurns: 1, swallowed: { beastId: "frog", back: 10 } };
      const { state, events } = light(withKage({ ana: inside }), 60, 40);
      expect(eventsOfType(events, "frogIgnited")).toMatchObject([{ tile: 60, fire: "black" }]);
      expect(playerOf(state, "ana")).toMatchObject({ position: 50, swallowed: null });
      expect(eventsOfType(events, "frogFled")).toMatchObject([{ from: 60, to: 80 }]);
      expect(state.beasts).toMatchObject([{ tile: 80, alight: { fire: "black", doomed: false } }]);
    });

    it("has nowhere to go with every lily taken or burning: it's gone to ash", () => {
      const scarlet = [20, 40].map((tile) => ({ tile, owner: "ana", turnsLeft: 3 }));
      const pond = [frog(), frog({ id: "other", tile: 80 })];
      const { state, events } = light({ ...withKage({}, pond), scarletFlames: scarlet }, 60);
      expect(eventsOfType(events, "beastLeft")).toMatchObject([{ beastId: "frog", burnt: true }]);
      expect(state.beasts).toMatchObject([{ id: "other", alight: null }]);
    });

    it("swallows nobody, and its tongue stays in", () => {
      const walked = roll(onTurnOf(duel({ ana: { position: 58 } }, [burning()]), "ana"), "ana", 5);
      expect(playerOf(walked.state, "ana")).toMatchObject({ position: 63, swallowed: null });
      const whistling = onTurnOf(
        duel({ morwen: { hand: cards("whistle") }, ana: { position: 58 } }, [burning()]),
        "morwen",
      );
      expectRuleError(() => play(whistling, "morwen", "c0", { beastId: "frog", targetId: "ana" }), "NO_BEAST");
    });

    it("is put out on her turn for a good part of her energy, and hunts again", () => {
      const asked = ready(duel({}, [burning()]));
      expect(asked.pendingOmen).toMatchObject({ kind: "douse", beastIds: ["frog"], cost: DOUSE_COST });
      const energy = playerOf(asked, "morwen").energy;
      const { state } = answer(asked, "morwen", { pay: true });
      expect(state.beasts).toMatchObject([{ id: "frog", alight: null }]);
      expect(playerOf(state, "morwen").energy).toBe(energy - DOUSE_COST);
      expect(roll(state, "morwen", 1).state.beasts).toHaveLength(1);
    });

    it("is ash as her turn ends if she lets it burn, or can't pay", () => {
      const left = answer(ready(duel({}, [burning()])), "morwen", { pay: false }).state;
      expect(left.beasts).toHaveLength(1);
      const over = roll(left, "morwen", 1);
      expect(over.state.beasts).toEqual([]);
      expect(eventsOfType(over.events, "beastLeft")).toMatchObject([{ burnt: true }]);

      const broke = ready(duel({ morwen: { energy: DOUSE_COST - 1, energyCharge: 0 } }, [burning()]));
      expect(broke.pendingOmen).toBeNull();
      expect(roll(broke, "morwen", 1).state.beasts).toEqual([]);
    });

    it("both at once cost her a single spell, and neither is asked to leave", () => {
      const asked = ready(duel({}, [burning(), burning({ id: "other", tile: 80 })]));
      expect(asked.pendingOmen).toMatchObject({ beastIds: ["frog", "other"], cost: DOUSE_COST });
      expect(answer(asked, "morwen", { pay: true }).state.beasts).toMatchObject([{ alight: null }, { alight: null }]);
    });

    it("keeps her from calling another where the ground burns", () => {
      const fire = [{ tile: 40, owner: "ana", turnsLeft: 5, burnsLeft: 2 }];
      const lit = { ...duel(), blackFlames: fire };
      expect(freeLilies(lit)).toEqual([20, 60, 80]);
      expectRuleError(() => activate(lit, "morwen", { beast: "frog", frogTiles: [40] }), "INVALID_LILY");
    });
  });

  it("spit out whoever is inside as they leave", () => {
    const inside = { position: 60, skipTurns: 2, swallowed: { beastId: "frog", back: 10 } };
    const start = table({ bia: { position: 30 }, ana: inside }, [frog({ roundsLeft: 1 })]);
    const { state } = roll(onTurnOf(start, "bia"), "bia", 1);
    expect(playerOf(state, "ana")).toMatchObject({ position: 50, swallowed: null });
  });
});

describe("the Voodoo Doll", () => {
  const stops = (dice: number, patches: Patches = {}) =>
    roll(duel({ morwen: { position: 10, energy: 8 }, ...patches }), "morwen", dice).state;

  it("asks on a bad tile, before anything happens to her", () => {
    const state = stops(2);
    expect(state.pendingOmen).toMatchObject({ kind: "doll", tile: 12, harm: "trap" });
    expect(playerOf(state, "morwen")).toMatchObject({ position: 12, energy: 8 });
  });

  it("hands the trap over: same tiles back, same curse, from where they stand", () => {
    const { state } = answer(stops(2), "morwen", { targetId: "ana" });
    expect(playerOf(state, "ana").position).toBe(46);
    expect(playerOf(state, "ana").energy).toBeLessThan(8);
    expect(playerOf(state, "morwen")).toMatchObject({ position: 12, energy: 8, morwen: { doll: 2 } });
  });

  it("kept, the tile acts on her", () => {
    const { state } = answer(stops(2), "morwen", {});
    expect(playerOf(state, "morwen")).toMatchObject({ position: 8, morwen: { doll: 0 } });
  });

  it("on a protected target it is spent and she suffers", () => {
    const { state, events } = answer(stops(2, { ana: { position: 50, divineAegis: 2 } }), "morwen", {
      targetId: "ana",
    });
    expect(hasEvent(events, "dollFailed")).toBe(true);
    expect(playerOf(state, "ana").position).toBe(50);
    expect(playerOf(state, "morwen")).toMatchObject({ position: 8, morwen: { doll: 2 } });
  });

  it("passes on a lost turn", () => {
    const { state } = answer(stops(6), "morwen", { targetId: "ana" });
    expect(playerOf(state, "morwen").skipTurns).toBe(0);
    // Ana was up next: her turn went by at once.
    expect(state.players[state.currentPlayerIndex]?.id).toBe("morwen");
  });

  it("knows a rival's snow for what it is", () => {
    const start = { ...table({ morwen: { position: 20 } }), enchantedTiles: [{ tile: 22, owner: "ana" }] };
    const { pendingOmen } = roll(withPlayers(start, { ana: { ability: "fairyBloom" } }), "morwen", 2).state;
    expect(pendingOmen).toMatchObject({ harm: "snow", targetIds: ["bia"] });
  });

  it("stays quiet at hell's gate, on good tiles and while it's away", () => {
    expect(roll(duel({ morwen: { position: 42 } }), "morwen", 2).state.pendingOmen).toBeNull();
    expect(roll(duel({ morwen: { position: 69 } }), "morwen", 1).state.pendingOmen).toBeNull();
    expect(stops(2, { morwen: { position: 10, morwen: { ...NO_MORWEN, doll: 1 } } }).pendingOmen).toBeNull();
  });

  describe("over Auric's water", () => {
    const flooded = (tile: number, position: number) => {
      const start = newGame(
        { ...BOARD, effects: { ...BOARD.effects, 18: { kind: "extraTurn" } } },
        { morwen: "beastCall", auric: "abyssalDominion", ana: null },
      );
      const spots = { morwen: { position, hand: [] }, auric: { position: 50 }, ana: { position: 30 } };
      return { ...withPlayers(start, spots), hiddenTraps: [], floodedTiles: [tile] };
    };

    it("gives the water away and keeps the good tile", () => {
      const asked = roll(flooded(18, 16), "morwen", 2).state;
      const { state, events } = answer(asked, "morwen", { targetId: "ana" });
      expect(hasEvent(events, "extraTurnGranted")).toBe(true);
      expect(playerOf(state, "ana").soakedBy).toBe("auric");
      expect(playerOf(state, "morwen").soakedBy).toBeNull();
    });

    it("still goes down hell's gate", () => {
      const asked = roll(flooded(44, 42), "morwen", 2).state;
      expect(playerOf(answer(asked, "morwen", { targetId: "ana" }).state, "morwen").position).toBeGreaterThan(100);
    });

    it("never offers the one whose water it is", () => {
      expect(roll(flooded(18, 16), "morwen", 2).state.pendingOmen).toMatchObject({ harm: "water", targetIds: ["ana"] });
    });

    it("under the Crimson Moon neither soaks her nor spoils the good tile", () => {
      const moonlit = withPlayers(flooded(18, 16), { morwen: { morwen: { ...NO_MORWEN, moon: 2 } } });
      const thrown = send(moonlit, { type: "rollDice", playerId: "morwen" }, [2, 2]).state;
      const { state, events } = answer(thrown, "morwen", { value: 2 });
      expect(hasEvent(events, "extraTurnGranted")).toBe(true);
      expect(playerOf(state, "morwen").soakedBy).toBeNull();
    });
  });

  it("is back after two calls", () => {
    const used = duel({ morwen: { position: 5, morwen: { ...NO_MORWEN, doll: 2 } } });
    const once = activate(used, "morwen", { beast: "wolf" }).state;
    expect(playerOf(once, "morwen").morwen.doll).toBe(1);
    const twice = activate(readyAbility(once, "morwen"), "morwen", { beast: "wolf" });
    expect(playerOf(twice.state, "morwen").morwen.doll).toBe(0);
    expect(hasEvent(twice.events, "dollReturned")).toBe(true);
  });
});

describe("the Crimson Moon", () => {
  const under = (patches: Patches = {}, beasts: Beast[] = []) =>
    duel({ morwen: { position: 10, energy: 8, morwen: { ...NO_MORWEN, moon: 2 } }, ...patches }, beasts);

  it("throws two dice and lets her pick", () => {
    const asked = roll(under(), "morwen", 3, 1).state;
    expect(asked.pendingOmen).toMatchObject({ kind: "dice", dice: [3, 1] });
    expectRuleError(() => answer(asked, "morwen", { value: 5 }), "INVALID_VALUE");
    expect(at(answer(asked, "morwen", { value: 1 }).state, "morwen")).toBe(11);
  });

  it("bad tiles and hell's gate leave her be", () => {
    const trap = answer(roll(under(), "morwen", 2, 1).state, "morwen", { value: 2 }).state;
    expect(playerOf(trap, "morwen")).toMatchObject({ position: 12, energy: 8 });
    const moon = { ...NO_MORWEN, moon: 2 };
    const gate = roll(under({ morwen: { position: 42, morwen: moon } }), "morwen", 2, 1).state;
    expect(at(answer(gate, "morwen", { value: 2 }).state, "morwen")).toBe(44);
  });

  it("her beasts take no food", () => {
    const hunted = onTurnOf(under({}, [wolf()]), "ana");
    expectRuleError(() => send(hunted, { type: "feedBeast", playerId: "ana", beastId: "wolf" }), "REFUSES_FOOD");
    const again = onTurnOf(under({ ana: { position: 58 } }, [frog({ eaten: ["ana"] })]), "ana");
    expect(playerOf(roll(again, "ana", 4).state, "ana").swallowed).not.toBeNull();
  });

  it("lasts the turn it's played and the next", () => {
    const holding = duel({ morwen: { energy: 10, hand: [card("crimsonMoon", "moon"), ...cards("windStep")] } });
    let { state } = play(holding, "morwen", "moon", { sacrificeUids: ["c0"] });
    for (const left of [2, 1]) {
      expect(playerOf(state, "morwen").morwen.moon).toBe(left);
      state = answer(roll(state, "morwen", 1, 1).state, "morwen", { value: 1 }).state;
      state = roll(state, "ana", 1).state;
    }
    expect(playerOf(state, "morwen").morwen.moon).toBe(0);
  });
});

describe("the Metamorphosis", () => {
  const holding = (patches: Patches = {}) =>
    table({
      ...patches,
      morwen: { position: 5, energy: 10, hand: [card("metamorphosis", "shift")], ...patches.morwen },
    });

  it("takes the place of the roll", () => {
    const { state } = play(holding(), "morwen", "shift", { form: "wolf" });
    expect(at(state, "morwen")).toBe(15);
    expect(state.players[state.currentPlayerIndex]?.id).toBe("ana");
  });

  it("the tile she stops on acts", () => {
    const { state } = play(holding({ morwen: { position: 4 } }), "morwen", "shift", { form: "wolf" });
    expect(state.pendingOmen).toMatchObject({ kind: "doll", tile: 14 });
  });

  it("clinging, she is towed for two rounds and then lets go", () => {
    const start = holding({ morwen: { position: 25 }, bia: { position: 30 }, ana: { position: 35 } });
    let { state } = play(start, "morwen", "shift", { form: "spider" });
    expect(at(state, "morwen")).toBe(27);
    state = roll(roll(state, "ana", 1).state, "bia", 5).state;
    expect(at(state, "morwen")).toBe(32);
    expect(playerOf(state, "morwen").morwen.cling).toMatchObject({ rounds: 1 });
    state = roll(roll(roll(state, "morwen", 1).state, "ana", 1).state, "bia", 6).state;
    expect(playerOf(state, "morwen").morwen.cling).toBeNull();
  });
});

describe("the Brood", () => {
  it("a spiderling ties one more rival for two rounds", () => {
    const start = table(
      {
        morwen: { position: 5, energy: 10, hand: [card("brood", "brood")] },
        ana: { position: 52 },
        bia: { position: 50 },
        cai: { position: 56 },
      },
      [spider()],
      ["ana", "bia", "cai"],
    );
    const { state } = play(start, "morwen", "brood");
    expect(at(state, "cai")).toBe(53);
    expect(state.beasts).toMatchObject([{ targets: ["ana", "bia", "cai"], cub: { target: "cai", roundsLeft: 2 } }]);
  });
});
