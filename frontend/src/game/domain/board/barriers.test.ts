import { describe, expect, it } from "vitest";
import type { AbilityId } from "../abilities/ability";
import type { Frog } from "../characters/morwen/types";
import { WALL_HP } from "../characters/tenzai/elements";
import { NO_TENZAI } from "../characters/tenzai/types";
import type { GameState, Player } from "../core/state";
import { cards, eventsOfType, hasEvent, newGame, onTurnOf, play, playerOf, roll, withPlayers } from "../testing";
import type { BoardDefinition } from "./board";

// What stands in the way of a walk, whoever set it there and whatever moved the walker.

const PLAIN: BoardDefinition = { size: 200, effects: {} };
const SWALLOWED = { swallowed: { beastId: "frog", back: 10 }, skipTurns: 1 };

const frogOn = (tile: number, patch: Partial<Frog> = {}): Frog => ({
  id: "frog",
  kind: "frog",
  owner: "morwen",
  form: "grown",
  tile,
  roundsLeft: 4,
  eaten: [],
  alight: null,
  ...patch,
});
const crystalOn = (tile: number) => ({ tile, owner: "bjorn", roundsLeft: 3 });
const wallOn = (tile: number, hp = WALL_HP) => ({ tile, owner: "tenzai", hp, maxHp: WALL_HP });

interface InTheWay {
  wall?: number;
  crystal?: number;
  frog?: number;
  hp?: number;
}

/** Everyone who can block a road at the table, `walker` at 10 and to play. */
function road(ability: AbilityId | null, { wall, crystal, frog, hp }: InTheWay, patch: Partial<Player> = {}) {
  const start = newGame(PLAIN, {
    walker: ability,
    tenzai: "fourElements",
    bjorn: "untamed",
    morwen: "beastCall",
  });
  const state: GameState = {
    ...start,
    hiddenTraps: [],
    elementals: { ...start.elementals, walls: wall === undefined ? [] : [wallOn(wall, hp)] },
    crystals: crystal === undefined ? [] : [crystalOn(crystal)],
    beasts: frog === undefined ? [] : [frogOn(frog)],
  };
  return withPlayers(state, {
    walker: { position: 10, energy: 10, hand: [], ...patch },
    tenzai: { position: 60 },
    bjorn: { position: 70 },
    morwen: { position: 80 },
  });
}
const at = (state: GameState, id = "walker") => playerOf(state, id).position;

describe("a roll meets the nearest thing in its way", () => {
  it("a wall takes all that's left of the walk, whatever waits behind it", () => {
    for (const behind of [{ frog: 13 }, { crystal: 13 }]) {
      const { state, events } = roll(road(null, { wall: 12, ...behind }), "walker", 6);
      expect(eventsOfType(events, "wallHit")).toMatchObject([{ damage: 5, hp: WALL_HP - 5 }]);
      expect(at(state)).toBe(11);
      expect(playerOf(state, "walker").swallowed).toBeNull();
    }
  });

  it("past a wall that crumbles it still meets what's behind", () => {
    const swallowed = roll(road(null, { wall: 12, hp: 2, frog: 13 }), "walker", 6);
    expect(playerOf(swallowed.state, "walker")).toMatchObject({ position: 13, swallowed: { beastId: "frog" } });
    const thrown = roll(road(null, { wall: 12, hp: 2, crystal: 13 }), "walker", 6);
    expect(at(thrown.state)).toBe(3);
  });

  it("on the same tile: wall, crystal, frog", () => {
    const walled = roll(road(null, { wall: 12, crystal: 12, frog: 12 }), "walker", 4);
    expect([at(walled.state), walled.state.crystals.length]).toEqual([11, 1]);
    const iced = roll(road(null, { crystal: 12, frog: 12 }), "walker", 4);
    expect([at(iced.state), iced.state.crystals.length]).toEqual([2, 0]);
    expect(playerOf(iced.state, "walker").swallowed).toBeNull();
  });

  it("of a crystal and a frog, the one they reach first", () => {
    const { state } = roll(road(null, { frog: 12, crystal: 14 }), "walker", 6);
    expect(playerOf(state, "walker")).toMatchObject({ position: 12, swallowed: { beastId: "frog" } });
    expect(state.crystals).toHaveLength(1);
  });
});

describe("so does every other walk", () => {
  it("a card's steps", () => {
    const state = road(null, { crystal: 11, frog: 12 }, { hand: cards("windStep") });
    expect(at(play(state, "walker", "c0").state)).toBe(1);
  });

  it("the run to an Alchemist's tile, hers or the one she sends a rival on", () => {
    const start = newGame(
      { size: 200, effects: { 14: { kind: "trap", to: 8 }, 24: { kind: "advance", to: 30 } } },
      {
        walker: "grandInversion",
        prey: null,
        morwen: "beastCall",
      },
    );
    const hand = cards("catalyticStep", "polarityContamination");
    const state = withPlayers(
      { ...start, hiddenTraps: [], beasts: [frogOn(12), frogOn(22, { id: "other" })] },
      { walker: { position: 10, energy: 10, hand }, prey: { position: 20 }, morwen: { position: 80 } },
    );
    const stepped = play(state, "walker", "c0").state;
    expect(playerOf(stepped, "walker")).toMatchObject({ position: 12, swallowed: { beastId: "frog" } });
    const sent = play(state, "walker", "c1", { targetId: "prey" }).state;
    expect(playerOf(sent, "prey")).toMatchObject({ position: 22, swallowed: { beastId: "other" } });
  });

  it("Auric's ride stops just short of a frog", () => {
    const start = road("abyssalDominion", { frog: 14 });
    const { state } = roll({ ...start, floodedTiles: [12] }, "walker", 2);
    expect(playerOf(state, "walker")).toMatchObject({ position: 13, swallowed: null });
  });

  it("Tenzai's bond and his breeze stop just short of one too", () => {
    const start = road(null, { frog: 62 });
    const bound: GameState = {
      ...start,
      elementals: { ...start.elementals, tethers: [{ owner: "tenzai", target: "walker", turnsLeft: 3, share: 0.5 }] },
    };
    expect(at(roll(bound, "walker", 6).state, "tenzai")).toBe(61);
    const breezy: GameState = {
      ...start,
      elementals: { ...start.elementals, breezes: [{ owner: "tenzai", doubled: false }] },
    };
    expect(at(roll(breezy, "walker", 6).state, "tenzai")).toBe(61);
  });

  it("and Zarek walking a roll out of his Void", () => {
    const start = newGame(PLAIN, { walker: null, zarek: "theVoid", morwen: "beastCall" });
    const state = withPlayers(
      { ...start, hiddenTraps: [], beasts: [frogOn(23)] },
      { walker: { position: 10, voidBound: { owner: "zarek", turns: 2 } }, zarek: { position: 20 } },
    );
    expect(at(roll(state, "walker", 5).state, "zarek")).toBe(22);
  });
});

describe("someone off the board", () => {
  it("inside a frog, isn't pulled along by his bond, and keeps his breeze armed", () => {
    const start = withPlayers(road(null, {}), { tenzai: { position: 60, ...SWALLOWED } });
    const bond = { owner: "tenzai", target: "walker", turnsLeft: 3, share: 0.5 };
    const bound: GameState = { ...start, elementals: { ...start.elementals, tethers: [bond] } };
    expect(at(roll(bound, "walker", 6).state, "tenzai")).toBe(60);

    const breeze = { owner: "tenzai", doubled: false };
    const breezy: GameState = { ...start, elementals: { ...start.elementals, breezes: [breeze] } };
    const { state } = roll(breezy, "walker", 6);
    expect([at(state), at(state, "tenzai")]).toEqual([16, 60]);
    expect(state.elementals.breezes).toEqual([breeze]);
  });

  it("nor does the Combustion go off from in there", () => {
    const loaded = { tenzai: { ...NO_TENZAI, combustion: { multiplier: 2, push: 5 } } };
    const blasts = (frog?: number) => {
      const near = withPlayers(road(null, { frog }, loaded), { tenzai: { position: 24 } });
      return hasEvent(roll(near, "walker", 6).events, "combustionExploded");
    };
    expect([blasts(), blasts(11)]).toEqual([true, false]);
  });

  it("nor walks a roll thrown inside his Void", () => {
    const start = newGame(PLAIN, { walker: null, zarek: "theVoid", morwen: "beastCall" });
    const state = withPlayers(start, {
      walker: { position: 10, voidBound: { owner: "zarek", turns: 2 } },
      zarek: { position: 20, ...SWALLOWED },
    });
    const after = roll(state, "walker", 5).state;
    expect([at(after), at(after, "zarek")]).toEqual([10, 20]);
  });
});

it("a stolen breeze never wins the match: it stops a tile short of the finish", () => {
  const start = withPlayers(road(null, {}), { tenzai: { position: 196 } });
  for (const doubled of [false, true]) {
    const state: GameState = { ...start, elementals: { ...start.elementals, breezes: [{ owner: "tenzai", doubled }] } };
    const after = roll(state, "walker", 6).state;
    expect(after.status).toBe("playing");
    expect(at(after, "tenzai")).toBe(start.board.finishTile - 1);
  }
});

it("under reversed time a roll from inside the Void still walks Zarek, and is spent", () => {
  const start = newGame(PLAIN, { walker: null, zarek: "theVoid" });
  const state = withPlayers(onTurnOf(start, "walker"), {
    walker: { position: 10, voidBound: { owner: "zarek", turns: 2 }, reversedRolls: 1 },
    zarek: { position: 20 },
  });
  const { state: after, events } = roll(state, "walker", 5);
  expect([at(after), at(after, "zarek")]).toEqual([10, 25]);
  expect(playerOf(after, "walker").reversedRolls).toBe(0);
  expect(hasEvent(events, "voidRollTaken")).toBe(true);
});
