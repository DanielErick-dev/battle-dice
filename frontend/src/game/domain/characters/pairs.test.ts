import { describe, expect, it } from "vitest";
import type { AbilityId } from "../abilities/ability";
import { linkRift } from "../board/board";
import { POWER_TOURNAMENT_BOARD } from "../board/presets";
import type { TileEffect } from "../board/types";
import type { GameState, Player } from "../core/state";
import { MAX_ENERGY } from "../core/energy";
import { playerIn } from "../core/draft";
import { GameRuleError } from "../core/errors";
import { projectState } from "../core/projection";
import { NO_AKANE } from "./akane/types";
import type { Frog, Spider } from "./morwen/types";
import {
  card,
  cards,
  draftOf,
  eventsOfType,
  hasEvent,
  newGame,
  onTurnOf,
  play,
  playerOf,
  roll,
  send,
  withPlayer,
  withPlayers,
} from "../testing";
import { leviathanLeap } from "./auric/tide";
import { CRYSTAL_PUSH } from "./bjorn/crystals";
import { glacialHunt } from "./bjorn/cards";
import { FLAME_PUSH } from "./kage/flames";
import { voidApex } from "./zarek/apex";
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

const pond = (tile: number, patch: Partial<Frog> = {}): Frog => ({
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

describe("one prison at a time", () => {
  const snowed = { position: 30, skipTurns: 2, snowbound: { owner: "fairy", rounds: 2 } };

  it("whistled into a frog, they leave the snow and its lost turns behind", () => {
    const start = newGame(PLAIN, { morwen: "beastCall", other: null, fairy: "fairyBloom" });
    const state = {
      ...withPlayers(start, { morwen: { hand: [card("whistle")], energy: 10 }, other: snowed }),
      beasts: [pond(35)],
    };
    const after = play(state, "morwen", "test:whistle", { beastId: "frog", targetId: "other" }).state;
    expect(playerOf(after, "other")).toMatchObject({ position: 35, skipTurns: 1, snowbound: null });
    expect(playerOf(after, "other").swallowed).not.toBeNull();
  });

  it("as when a teammate shoves them into one", () => {
    const start = newGame(PLAIN, { ally: null, other: null, fairy: "fairyBloom", morwen: "beastCall" });
    const teams = { fairy: { team: 1 }, morwen: { team: 1 } };
    const state = {
      ...withPlayers(start, {
        ...teams,
        ally: { team: 0, hand: [card("friendlyShove")], energy: 10 },
        other: { team: 0, ...snowed },
      }),
      beasts: [pond(32)],
    };
    const after = play(state, "ally", "test:friendlyShove", { targetId: "other" }).state;
    expect(playerOf(after, "other")).toMatchObject({ position: 32, skipTurns: 1, snowbound: null });
  });

  it("nor does the snow follow anyone into the Void", () => {
    const start = newGame(PLAIN, { zarek: "theVoid", other: null, fairy: "fairyBloom" });
    const draft = draftOf(withPlayer(start, "other", snowed));
    voidApex(draft, "zarek");
    expect(playerIn(draft, "other")).toMatchObject({ skipTurns: 0, snowbound: null });
    expect(playerIn(draft, "other").voidBound).not.toBeNull();
  });
});

describe("the Necromancer in Morwen's web", () => {
  const web: Spider = {
    id: "spider",
    kind: "spider",
    owner: "morwen",
    targets: ["necro", "other"],
    roundsLeft: 4,
    calm: 0,
    stirred: false,
    yanked: false,
    spots: { necro: 30, other: 29 },
    cub: null,
  };
  const tied = (tile: number, patch: Partial<Player> = {}) => {
    const board = { size: 200, effects: { 31: { kind: "trap", to: 28 } } } as const;
    const start = newGame(board, { necro: "raiseDead", other: null, morwen: "beastCall" });
    return {
      ...withPlayers(start, { necro: { position: 30, energy: 10, hand: [], ...patch }, other: { position: 29 } }),
      dead: [{ id: "bones", owner: "necro", tile, of: "other" }],
      beasts: [web],
    };
  };

  it("gets up in another body out of it, and drags no one along", () => {
    const { state, events } = roll(tied(38), "necro", 1);
    expect(playerOf(state, "necro").position).toBe(38);
    expect(playerOf(state, "other").position).toBe(29);
    expect(eventsOfType(events, "beastLeft")).toMatchObject([{ beast: "spider", snapped: true }]);
  });

  it("as with a Body Swap", () => {
    const { state } = play(tied(50, { hand: [card("bodySwap")] }), "necro", "test:bodySwap", { beastId: "bones" });
    expect([playerOf(state, "necro").position, playerOf(state, "other").position]).toEqual([50, 29]);
    expect(state.beasts).toEqual([]);
  });
});

describe("the Fairy's snow under a teammate", () => {
  const stops = (effect: TileEffect, patch: Partial<GameState> = {}) => {
    const start = newGame({ size: 200, effects: { 12: effect } }, { ally: null, fairy: "fairyBloom", rival: null });
    const teams = { ally: { position: 10, team: 0, hand: [] }, fairy: { team: 0 }, rival: { team: 1 } };
    const state = { ...withPlayers(start, teams), enchantedTiles: [{ tile: 12, owner: "fairy" }], ...patch };
    return playerOf(roll(state, "ally", 2).state, "ally");
  };

  it("lets them have what's good on the tile, and keeps what's bad from them", () => {
    expect(stops({ kind: "advance", to: 18 }).position).toBe(18);
    expect(stops({ kind: "portal", to: 25 }).position).toBe(25);
    expect(stops({ kind: "card" }).hand).toHaveLength(1);
    expect(stops({ kind: "trap", to: 5 }).position).toBe(12);
    expect(stops({ kind: "skipTurn" }).skipTurns).toBe(0);
  });

  it("but not once the Alchemist has turned it against them", () => {
    expect(stops({ kind: "advance", to: 18 }, { inversion: { owner: "rival", turnsLeft: 2 } }).position).toBe(12);
  });
});

describe("a walk stopped by a frog", () => {
  const facing = (ability: AbilityId, patch: Partial<Player>, frog: Partial<Frog> = {}) => {
    const start = newGame(PLAIN, { walker: ability, morwen: "beastCall", prey: null });
    const spots = { walker: { position: 10, energy: 10, hand: [], ...patch }, morwen: { position: 80 } };
    return {
      ...withPlayers(start, { ...spots, prey: { position: 11 } }),
      beasts: [pond(13, frog)],
      scarletFlames: [{ tile: 13, owner: "walker", turnsLeft: 3 }],
    };
  };
  const onEmbers = { akane: { ...NO_AKANE, emberStep: true } };

  it("goes no further until the toll is settled, not even by the Ember Step or the Avalanche", () => {
    const asked = roll(facing("fireZone", onEmbers, { eaten: ["walker"] }), "walker", 5).state;
    expect(asked.pendingOmen?.kind).toBe("toll");
    expect(playerOf(asked, "walker")).toMatchObject({ position: 13, akane: { emberStep: true } });

    const rush = facing("untamed", { hand: [card("avalanche")] }, { eaten: ["walker"] });
    const { state } = play(rush, "walker", "test:avalanche");
    expect(state.pendingOmen?.kind).toBe("toll");
    expect(playerOf(state, "walker").position).toBe(13);
  });

  it("nobody slides on from inside it", () => {
    const { state, events } = roll(facing("fireZone", onEmbers), "walker", 5);
    expect(playerOf(state, "walker").position).toBe(13);
    expect(playerOf(state, "walker").swallowed).not.toBeNull();
    expect(hasEvent(events, "emberSlid")).toBe(false);
  });
});
