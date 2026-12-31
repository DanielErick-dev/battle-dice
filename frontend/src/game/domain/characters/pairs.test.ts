import { describe, expect, it } from "vitest";
import { linkRift } from "../board/board";
import { POWER_TOURNAMENT_BOARD } from "../board/presets";
import type { GameState } from "../core/state";
import { MAX_ENERGY } from "../core/energy";
import { GameRuleError } from "../core/errors";
import { projectState } from "../core/projection";
import { cards, draftOf, newGame, onTurnOf, play, playerOf, roll, send, withPlayer, withPlayers } from "../testing";
import { leviathanLeap } from "./auric/tide";
import { CRYSTAL_PUSH } from "./bjorn/crystals";
import { glacialHunt } from "./bjorn/cards";
import { FLAME_PUSH } from "./kage/flames";
import { openRift } from "./zarek/rifts";

// Two characters' powers meeting on the same tile: what neither of their own tests would catch.

const PLAIN = { size: 200, effects: {} } as const;
const HELL = newGame(POWER_TOURNAMENT_BOARD, { anyone: null }).board.tracks.find(({ realm }) => realm === "infernal")!;
/** A way into hell other than its first portal: they come back out by its own exit. */
const LAST_ENTRY = HELL.entries.at(-1)!;

describe("Zarek's rifts for the Alchemist", () => {
  const withRift = (inverted: boolean): GameState => {
    const state = newGame(PLAIN, { alchemist: "grandInversion", zarek: "theVoid" });
    const board = linkRift(state.board, openRift(state.board, 51, "zarek", { kind: "trap", back: 4 }, false));
    return {
      ...withPlayer(state, "alchemist", { position: 50, energy: 10, hand: cards("catalyticStep") }),
      board,
      inversion: inverted ? { owner: "alchemist", turnsLeft: 2 } : null,
    };
  };

  it("a rift's trap throws her as far ahead as it would have thrown her back", () => {
    const { state } = roll(withRift(true), "alchemist", 2);
    expect(state.status).not.toBe("finished");
    expect(playerOf(state, "alchemist").position).toBe(55);
  });

  it("so does the one her Catalytic Step runs to", () => {
    const { state } = play(withRift(false), "alchemist", "c0");
    expect(playerOf(state, "alchemist").position).toBe(55);
  });
});

describe("hell, entered by another portal", () => {
  it("black fire throws them back out by the portal they came in through", () => {
    const start = newGame(POWER_TOURNAMENT_BOARD, { kage: "ocularAwakening", other: null });
    const tile = HELL.tiles[3]!;
    const state = {
      ...withPlayer(start, "other", { position: HELL.tiles[2]!, realmEntry: LAST_ENTRY }),
      blackFlames: [{ tile, owner: "kage", turnsLeft: 5, burnsLeft: 2 }],
    };
    const after = roll(onTurnOf(state, "other"), "other", 1).state;
    expect(playerOf(after, "other").position).toBe(LAST_ENTRY.portal - (FLAME_PUSH - 4));
  });

  it("Slippery Track inside it doesn't forget the way out", () => {
    const start = newGame(POWER_TOURNAMENT_BOARD, { fairy: "fairyBloom", other: null });
    const state = {
      ...withPlayers(start, {
        fairy: { position: HELL.tiles[13]!, realmEntry: LAST_ENTRY, energy: 10, hand: cards("slipperyTrack") },
        other: { position: HELL.tiles[14]!, realmEntry: LAST_ENTRY },
      }),
      enchantedTiles: [{ tile: HELL.tiles[16]!, owner: "fairy" }],
    };
    const after = play(state, "fairy", "c0", { targetId: "other" }).state;
    expect(playerOf(after, "other")).toMatchObject({ position: HELL.tiles[16]!, realmEntry: LAST_ENTRY });
  });

  it("the Glacial Hunt only reaches out by Bjorn's own exit", () => {
    const start = newGame(POWER_TOURNAMENT_BOARD, { bjorn: "untamed", other: null });
    const near = HELL.exit + 1;
    const state = withPlayers(start, {
      bjorn: { position: HELL.tiles[6]!, realmEntry: LAST_ENTRY },
      other: { position: near },
    });
    const draft = draftOf(state);
    glacialHunt(draft, "bjorn");
    expect(draft.players.find(({ id }) => id === "other")!.position).toBe(near);
  });
});

it("deleting a Corrupted Card can't take a Sealed Scroll with it", () => {
  const start = newGame(PLAIN, { other: null, alva: "empPulse", scribe: "poisonedContract" });
  const scroll = { uid: "scroll", cardId: "sealedScroll", scroll: { owner: "scribe", genuine: true } } as const;
  const state = withPlayer(start, "other", { corrupted: 1, hand: [scroll] });
  expect(() => send(state, { type: "purgeCorrupted", playerId: "other", cardUid: "scroll" })).toThrow(GameRuleError);
});

describe("Bjorn's crystals", () => {
  const crystals = [{ tile: 15, owner: "bjorn", roundsLeft: 3 }];

  it("cut an advance tile's walk short", () => {
    const board = { size: 60, effects: { 12: { kind: "advance", to: 18 } } } as const;
    const state = {
      ...withPlayer(newGame(board, { other: null, bjorn: "untamed" }), "other", { position: 10 }),
      crystals,
    };
    const after = roll(state, "other", 2).state;
    expect(playerOf(after, "other").position).toBe(15 - CRYSTAL_PUSH);
    expect(after.crystals).toEqual([]);
  });

  it("cut short the walk of a trap the Alchemist turned", () => {
    const board = { size: 60, effects: { 12: { kind: "trap", to: 5 } } } as const;
    const start = newGame(board, { alchemist: "grandInversion", bjorn: "untamed" });
    const state = {
      ...withPlayer(start, "alchemist", { position: 10 }),
      crystals,
      inversion: { owner: "alchemist", turnsLeft: 2 },
    };
    expect(playerOf(roll(state, "alchemist", 2).state, "alchemist").position).toBe(15 - CRYSTAL_PUSH);
  });
});

it("nobody burning on Akane's fire gains energy, not even from Celestial Light", () => {
  const start = newGame(PLAIN, { other: null, akane: "fireZone" });
  const lit = (burning: number) =>
    playerOf(
      play(
        withPlayer(start, "other", { burning, burnedBy: "akane", energy: 1, hand: cards("celestialLight") }),
        "other",
        "c0",
      ).state,
      "other",
    ).energy;
  expect([lit(0), lit(2)]).toEqual([MAX_ENERGY, 1]);
});

it("Morwen in armour may still pass a trap of the board on to the doll", () => {
  const board = { size: 60, effects: { 12: { kind: "trap", to: 8 } } } as const;
  const state = withPlayers(newGame(board, { morwen: "beastCall", other: null }), {
    morwen: { position: 10, spectralArmour: 2 },
    other: { position: 20 },
  });
  expect(roll(state, "morwen", 2).state.pendingOmen?.kind).toBe("doll");
});

it("the turn Hell's Debt takes is the extra one just earned", () => {
  const board = { size: 200, effects: { 12: { kind: "extraTurn" } } } as const;
  const state = withPlayer(newGame(board, { debtor: null, other: null }), "debtor", {
    position: 10,
    soulMark: { by: "other", wounds: ["turn"] },
  });
  const after = roll(state, "debtor", 2).state;
  expect(after.players[after.currentPlayerIndex]?.id).toBe("other");
  expect(playerOf(after, "debtor").skipTurns).toBe(0);
});

it("the Sea Dragon's wave finds the leader by the way walked, not by a rift's number", () => {
  const start = newGame(PLAIN, { auric: "abyssalDominion", zarek: "theVoid", other: null });
  const rift = openRift(start.board, 20, "zarek", { kind: "trap", back: 4 }, false);
  const state = {
    ...withPlayers(start, { zarek: { position: rift.id }, other: { position: 150 } }),
    board: linkRift(start.board, rift),
  };
  const draft = draftOf(state);
  leviathanLeap(draft, "auric");
  expect(draft.floodedTiles).toContain(150);
});

it("an unseen Warden's way into a realm is nobody's to know", () => {
  const start = newGame(POWER_TOURNAMENT_BOARD, { warden: "faceTheft", other: null });
  const { warden } = playerOf(start, "warden");
  const state = withPlayer(start, "warden", {
    position: HELL.tiles[4]!,
    realmEntry: LAST_ENTRY,
    warden: { ...warden, shadow: 2 },
  });
  expect(playerOf(projectState(state, "other"), "warden").realmEntry).toBeNull();
  expect(playerOf(projectState(state, "warden"), "warden").realmEntry).toEqual(LAST_ENTRY);
});
