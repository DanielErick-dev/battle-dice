import { describe, expect, it } from "vitest";
import type { BoardDefinition } from "../../board/board";
import {
  activate,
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
import type { GameState } from "../../core/state";
import { DELUGE_RIDE, REVERSE_ROUNDS, TUNNEL_WHIRLPOOL, UNDERTOW_CHARGE } from "./cards";
import {
  DOMINION_TILES,
  FLOOD_RECHARGE,
  LEVIATHAN_ROUNDS,
  SUBMERGED_AT,
  SURF_TILES,
  TOLL_CHARGE,
  TOLL_ENERGY,
} from "./tide";

const BOARD: BoardDefinition = { size: 120, effects: { 40: { kind: "trap", to: 36 } } };

const duel = () => newGame(BOARD, { auric: "abyssalDominion", rival: "doubleCast" });
const holding = (state: GameState, ...ids: Parameters<typeof cards>) =>
  withPlayer(state, "auric", { hand: cards(...ids), energy: 10 });
const flooded = (state: GameState, ...tiles: number[]): GameState => ({ ...state, floodedTiles: tiles });
const range = (from: number, count: number) => Array.from({ length: count }, (_, index) => from + index);

describe("Abyssal Dominion", () => {
  it(`floods the ${DOMINION_TILES} tiles ahead, washing spells for energy, and pulls the nearest opponent in`, () => {
    const start: GameState = {
      ...withPlayers(readyAbility(duel(), "auric"), {
        auric: { position: 10, energy: 0 },
        rival: { position: 20 },
      }),
      blackFlames: [{ tile: 12, owner: "rival", turnsLeft: 3, burnsLeft: 2 }],
    };
    const { state, events } = activate(start, "auric");
    expect(state.floodedTiles).toEqual(range(11, DOMINION_TILES));
    expect(state.blackFlames).toEqual([]);
    expect(playerOf(state, "auric").energy).toBe(1);
    expect(playerOf(state, "rival")).toMatchObject({ position: 15, soakedBy: "auric" });
    expect(eventsOfType(events, "whirlpoolPulled")).toHaveLength(1);
  });

  it("leaves the board's own traps where they are", () => {
    const start = withPlayer(readyAbility(duel(), "auric"), "auric", { position: 37 });
    const { state } = activate(start, "auric");
    expect(state.floodedTiles).toContain(40);
    expect(state.destroyedTraps).toEqual([]);
  });
});

describe("Hydrodynamic Swim (passive)", () => {
  it(`rides ${SURF_TILES} more tiles per flooded stretch his walk enters`, () => {
    const start = withPlayer(flooded(duel(), 12, 13), "auric", { position: 10 });
    expect(playerOf(roll(start, "auric", 4).state, "auric").position).toBe(14 + SURF_TILES);
    // Starting in the water he enters nothing.
    const wet = withPlayer(flooded(duel(), 10, 11), "auric", { position: 10 });
    expect(playerOf(roll(wet, "auric", 4).state, "auric").position).toBe(14);
  });

  it(`a soaked opponent's next die is halved, paying ${TOLL_ENERGY} energy and ${TOLL_CHARGE} charge to Auric`, () => {
    const start = withPlayers(onTurnOf(flooded(duel(), 5), "rival"), {
      rival: { position: 1, energy: 3 },
      auric: { energy: 0, abilityCharge: 0 },
    });
    const soaked = roll(start, "rival", 4).state;
    expect(playerOf(soaked, "rival").soakedBy).toBe("auric");
    const before = roll(soaked, "auric", 1).state;
    const { state: next, events } = roll(before, "rival", 5);
    expect(playerOf(next, "rival")).toMatchObject({ position: 5 + 2, soakedBy: null });
    expect(playerOf(next, "rival").energy).toBe(playerOf(before, "rival").energy - TOLL_ENERGY);
    expect(eventsOfType(events, "tideToll")).toEqual([
      expect.objectContaining({ playerId: "auric", energy: TOLL_ENERGY, charge: TOLL_CHARGE }),
    ]);
  });
});

describe("Auric's cards", () => {
  it(`Purifying Undertow: his tile and the next two flood, +${UNDERTOW_CHARGE} charge`, () => {
    const start = withPlayer(holding(duel(), "purifyingUndertow"), "auric", { position: 10 });
    const { state } = play(start, "auric", "c0");
    expect(state.floodedTiles).toEqual([10, 11, 12]);
    expect(playerOf(state, "auric").abilityCharge).toBe(1 + UNDERTOW_CHARGE);
  });

  it(`Reverse Current: for ${REVERSE_ROUNDS} rounds an opponent rolling from the water walks back`, () => {
    const start = withPlayer(holding(flooded(duel(), 20), "reverseCurrent"), "rival", { position: 20 });
    const reversed = play(start, "auric", "c0").state;
    const after = roll(roll(reversed, "auric", 1).state, "rival", 6).state;
    // Halved too? No: only a soaked die is; standing in the water from before only reverses.
    expect(playerOf(after, "rival").position).toBe(14);
  });

  it(`Current Tunnel: to the farthest water ahead, a surf on, and a whirlpool within ${TUNNEL_WHIRLPOOL} behind`, () => {
    const start = withPlayers(holding(flooded(duel(), 10, 25, 30), "currentTunnel"), {
      auric: { position: 10 },
      rival: { position: 14 },
    });
    const { state, events } = play(start, "auric", "c0");
    expect(eventsOfType(events, "tunnelDived")).toEqual([expect.objectContaining({ from: 10, to: 30 })]);
    expect(playerOf(state, "auric").position).toBe(30 + SURF_TILES);
    expect(playerOf(state, "rival").position).toBe(10);
    expectRuleError(() => play(holding(duel(), "currentTunnel"), "auric", "c0"), "NO_WATER_AHEAD");
  });

  it(`Sea Dragon's Dive: everyone else loses a turn now and every ${LEVIATHAN_ROUNDS} of his turns`, () => {
    const start = withPlayer(holding(duel(), "seaDragonDive"), "rival", { position: 30 });
    const { state } = play(start, "auric", "c0");
    expect(playerOf(state, "rival").skipTurns).toBe(1);
    expect(state.floodedTiles).toEqual([30, 31, 32]);
    expect(playerOf(state, "auric").auric.leviathan).toBe(LEVIATHAN_ROUNDS);
  });

  it("Deluge: every opponent's spell washed off, opponents pulled into the water, the dragon leaping", () => {
    const start: GameState = {
      ...withPlayers(holding(flooded(duel(), 50), "sunkenDeluge"), {
        auric: { position: 10 },
        rival: { position: 60 },
      }),
      blackFlames: [{ tile: 90, owner: "rival", turnsLeft: 3, burnsLeft: 2 }],
    };
    const { state } = play(start, "auric", "c0");
    expect(state.blackFlames).toEqual([]);
    expect(state.floodedTiles).toEqual(expect.arrayContaining([50, 90]));
    expect(playerOf(state, "rival")).toMatchObject({ position: 50, skipTurns: 1 });
    expect(playerOf(state, "auric").auric.leviathan).toBe(LEVIATHAN_ROUNDS);
  });

  it(`Deluge in the Sunken Kingdom rides ${DELUGE_RIDE} tiles`, () => {
    const start = withPlayer(holding(flooded(duel(), ...range(60, SUBMERGED_AT)), "sunkenDeluge"), "auric", {
      position: 10,
    });
    expect(playerOf(play(start, "auric", "c0").state, "auric").position).toBe(10 + DELUGE_RIDE);
  });
});

describe("the Sunken Kingdom", () => {
  it(`with ${SUBMERGED_AT} flooded tiles he floods one at will, then waits ${FLOOD_RECHARGE} of his turns`, () => {
    const start = flooded(duel(), ...range(60, SUBMERGED_AT));
    const { state } = send(start, { type: "floodTile", playerId: "auric", tile: 5 });
    expect(state.floodedTiles).toContain(5);
    expect(playerOf(state, "auric").auric.floodRecharge).toBe(FLOOD_RECHARGE);
    expectRuleError(() => send(state, { type: "floodTile", playerId: "auric", tile: 6 }), "ALREADY_FLOODED");
    const later = withPlayer(state, "auric", { auric: { ...playerOf(state, "auric").auric, floodRecharge: 0 } });
    expect(send(later, { type: "floodTile", playerId: "auric", tile: 6 }).state.floodedTiles).toContain(6);
    expectRuleError(() => send(duel(), { type: "floodTile", playerId: "auric", tile: 6 }), "NOT_SUBMERGED");
  });

  it("recharges one of his turns at a time", () => {
    let state = send(flooded(duel(), ...range(60, SUBMERGED_AT)), {
      type: "floodTile",
      playerId: "auric",
      tile: 5,
    }).state;
    const left = [];
    for (let round = 0; round < FLOOD_RECHARGE; round++) {
      state = roll(roll(state, "auric", 1).state, "rival", 1).state;
      left.push(playerOf(state, "auric").auric.floodRecharge);
    }
    expect(left).toEqual([2, 1, 0]);
  });
});
