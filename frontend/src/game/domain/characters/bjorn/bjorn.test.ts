import { describe, expect, it } from "vitest";
import type { BoardDefinition } from "../../board/board";
import {
  activate,
  cards,
  eventsOfType,
  newGame,
  onTurnOf,
  play,
  playerOf,
  readyAbility,
  roll,
  withPlayer,
  withPlayers,
} from "../../testing";
import type { GameState } from "../../core/state";
import { AVALANCHE_MOMENTUM, AVALANCHE_STEP, HUNT_DEBT, HUNT_PUSH, HUNT_STEP, SCENT_EXTRA, SCENT_STEP } from "./cards";
import { CRYSTAL_PUSH, CRYSTAL_ROUNDS, CRYSTAL_ROW } from "./crystals";
import { BRUTE_ENERGY, BRUTE_PUSH, TRAMPLE_PUSH } from "./untamed";

const BOARD: BoardDefinition = { size: 120, effects: {} };

const duel = () => newGame(BOARD, { wolf: "untamed", rival: "doubleCast" });
const holding = (state: GameState, ...ids: Parameters<typeof cards>) =>
  withPlayer(state, "wolf", { hand: cards(...ids), energy: 10 });

describe("Untamed Fury's Brute Force", () => {
  it(`throws whoever he crosses ${BRUTE_PUSH} back and tears ${BRUTE_ENERGY} energy off them`, () => {
    const start = withPlayers(readyAbility(duel(), "wolf"), {
      wolf: { position: 10, energy: 0 },
      rival: { position: 30, energy: 5 },
    });
    const unleashed = activate(start, "wolf").state;
    const after = roll(withPlayer(unleashed, "rival", { position: 12 }), "wolf", 4).state;
    expect(playerOf(after, "rival")).toMatchObject({ position: 12 - BRUTE_PUSH, energy: 5 - BRUTE_ENERGY });
    expect(playerOf(after, "wolf").energy).toBeGreaterThanOrEqual(BRUTE_ENERGY);
  });
});

describe("Bjorn's cards", () => {
  it(`Scent of Blood: ${SCENT_STEP} ahead, ${SCENT_EXTRA} more with prey within reach`, () => {
    const alone = withPlayers(holding(duel(), "scentOfBlood"), { wolf: { position: 10 }, rival: { position: 60 } });
    expect(playerOf(play(alone, "wolf", "c0").state, "wolf").position).toBe(10 + SCENT_STEP);
    const prey = withPlayers(holding(duel(), "scentOfBlood"), { wolf: { position: 10 }, rival: { position: 16 } });
    expect(playerOf(play(prey, "wolf", "c0").state, "wolf").position).toBe(10 + SCENT_STEP + SCENT_EXTRA);
  });

  it("Double Impact: the trample throws twice as far through his next turn", () => {
    const start = withPlayers(holding(duel(), "doubleImpact"), { wolf: { position: 10 }, rival: { position: 30 } });
    const doubled = play(start, "wolf", "c0").state;
    const after = roll(withPlayer(doubled, "rival", { position: 13 }), "wolf", 3).state;
    expect(playerOf(after, "rival").position).toBe(13 - 2 * TRAMPLE_PUSH);
  });

  it(`Glacial Seismic Punch: ${CRYSTAL_ROW} crystals ahead of each opponent, throwing them ${CRYSTAL_PUSH} back`, () => {
    const start = withPlayers(holding(duel(), "glacialPunch"), { wolf: { position: 5 }, rival: { position: 40 } });
    const { state } = play(start, "wolf", "c0");
    expect(state.crystals.map((crystal) => crystal.tile)).toEqual([41, 42, 43, 44, 45]);
    expect(state.crystals.every((crystal) => crystal.roundsLeft === CRYSTAL_ROUNDS)).toBe(true);
    const { state: hit, events } = roll(onTurnOf(state, "rival"), "rival", 3);
    expect(playerOf(hit, "rival").position).toBe(41 - CRYSTAL_PUSH);
    expect(eventsOfType(events, "crystalShattered")).toHaveLength(1);
    expect(hit.crystals).toHaveLength(CRYSTAL_ROW - 1);
  });

  it("crystals melt after their rounds and never touch Bjorn", () => {
    const iced: GameState = {
      ...withPlayer(duel(), "wolf", { position: 10 }),
      crystals: [{ tile: 12, owner: "wolf", roundsLeft: 1 }],
    };
    expect(playerOf(roll(iced, "wolf", 3).state, "wolf").position).toBe(13);
    const melted = roll(roll(iced, "wolf", 1).state, "rival", 1);
    expect(melted.state.crystals).toEqual([]);
  });

  it(`Unstoppable Avalanche: ${AVALANCHE_STEP} ahead, ${AVALANCHE_MOMENTUM} more for each one trampled`, () => {
    const start = withPlayers(holding(duel(), "avalanche"), { wolf: { position: 10 }, rival: { position: 13 } });
    expect(playerOf(play(start, "wolf", "c0").state, "wolf").position).toBe(10 + AVALANCHE_STEP + AVALANCHE_MOMENTUM);
  });

  it(`Hunt of the Glacial Alpha: Untamed, a ${HUNT_STEP}-tile charge throwing ${HUNT_PUSH} back, and a ${HUNT_DEBT}-tile debt`, () => {
    const start = withPlayers(holding(duel(), "glacialHunt"), { wolf: { position: 10 }, rival: { position: 15 } });
    const { state } = play(start, "wolf", "c0");
    expect(playerOf(state, "wolf")).toMatchObject({ position: 10 + HUNT_STEP });
    expect(playerOf(state, "wolf").untamed).toBeGreaterThan(0);
    expect(playerOf(state, "rival")).toMatchObject({ position: 15 - HUNT_PUSH, moveDebt: HUNT_DEBT });
    // The debt eats the die before it moves.
    const paying = roll(onTurnOf(state, "rival"), "rival", 6).state;
    expect(playerOf(paying, "rival")).toMatchObject({ position: 15 - HUNT_PUSH, moveDebt: HUNT_DEBT - 6 });
  });
});
