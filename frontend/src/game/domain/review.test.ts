import { describe, expect, it } from "vitest";
import type { BoardDefinition } from "./board/board";
import { NO_WARDEN } from "./characters/warden/types";
import { projectEvents, projectState } from "./core/projection";
import {
  card,
  cards,
  eventsOfType,
  expectRuleError,
  newGame,
  onTurnOf,
  play,
  playerOf,
  roll,
  send,
  withPlayer,
  withPlayers,
} from "./testing";
import type { CardInstance, GameState } from "./core/state";

// Regressions found in the 2026-11-22 review of the five reworked characters.

const BOARD: BoardDefinition = { size: 120, effects: {} };
const scroll = (genuine: boolean, uid = genuine ? "true" : "false"): CardInstance => ({
  uid,
  cardId: "sealedScroll",
  scroll: { owner: "scribe", genuine },
});

describe("Sealed Scrolls only leave a hand torn up", () => {
  it("can't be burnt as a card's sacrifice", () => {
    const start = withPlayer(newGame(BOARD, { p: "doubleCast", scribe: "poisonedContract", r: "doubleCast" }), "p", {
      hand: [card("fateSwap"), scroll(false)],
      energy: 10,
    });
    expectRuleError(
      () => play(start, "p", "test:fateSwap", { targetId: "r", sacrificeUids: ["false"] }),
      "INVALID_SACRIFICE",
    );
  });
});

describe("a stolen Untamed", () => {
  it("doesn't stop the Warden's own Face Theft charging", () => {
    const start = withPlayer(newGame(BOARD, { warden: "faceTheft", rival: "doubleCast" }), "warden", {
      warden: { ...NO_WARDEN, stolen: ["untamed"] },
    });
    const fired = send(start, { type: "useStolenAbility", playerId: "warden", slot: 0 }).state;
    expect(playerOf(fired, "warden").untamed).toBeGreaterThan(0);
    const next = roll(roll(fired, "warden", 1).state, "rival", 1).state;
    expect(playerOf(next, "warden").abilityCharge).toBeGreaterThan(playerOf(fired, "warden").abilityCharge);
  });
});

describe("Auric's surf", () => {
  it("stops short of someone's ice crystal", () => {
    const start: GameState = {
      ...withPlayer(newGame(BOARD, { auric: "abyssalDominion", wolf: "untamed" }), "auric", { position: 10 }),
      floodedTiles: [12],
      crystals: [{ tile: 15, owner: "wolf", roundsLeft: 3 }],
    };
    expect(playerOf(roll(start, "auric", 2).state, "auric").position).toBe(14);
  });
});

describe("the Blood Prophecy", () => {
  it("counts a seal stepped on as a misstep, though the seal breaks", () => {
    const state: GameState = {
      ...withPlayers(onTurnOf(newGame(BOARD, { scribe: "poisonedContract", rival: "doubleCast" }), "rival"), {
        rival: {
          position: 10,
          prophecy: {
            owner: "scribe",
            clauses: ["misstep"],
            armed: true,
            tally: { die: null, cards: 0, ability: false, gained: false, misstep: false, approach: false },
          },
        },
        scribe: { position: 80 },
      }),
      seals: [{ tile: 13, kind: "ash", owner: "scribe" }],
    };
    const { events } = roll(state, "rival", 3);
    expect(eventsOfType(events, "prophecyJudged")).toEqual([expect.objectContaining({ hits: 1 })]);
  });

  it("can't be written on a Warden out of sight", () => {
    const start = withPlayers(newGame(BOARD, { scribe: "poisonedContract", warden: "faceTheft" }), {
      scribe: { scribe: { ink: 4 } },
      warden: { warden: { ...NO_WARDEN, shadow: 2 } },
    });
    expectRuleError(
      () =>
        send(start, { type: "writeProphecy", playerId: "scribe", targetId: "warden", clauses: ["hasty", "restless"] }),
      "INVALID_TARGET",
    );
  });
});

describe("a forced card (Cursed Hand Spasm)", () => {
  it("is turned away by its target's armour like any card", () => {
    const start = withPlayers(newGame(BOARD, { scribe: "poisonedContract", rival: "doubleCast" }), {
      scribe: { hand: cards("cursedHandSpasm"), energy: 10, spectralArmour: 2, position: 40 },
      rival: { hand: [card("arcaneBlast")], position: 20 },
    });
    const { state, events } = play(start, "scribe", "c0", { targetId: "rival" });
    expect(eventsOfType(events, "cardBlocked")).toHaveLength(1);
    expect(playerOf(state, "scribe").position).toBe(40);
  });
});

describe("an unseen Warden online", () => {
  it("is shown on his decoy and his walks are left out for everyone else", () => {
    const start = withPlayer(newGame(BOARD, { warden: "faceTheft", rival: "doubleCast" }), "warden", {
      position: 30,
      warden: { ...NO_WARDEN, clone: 12 },
    });
    expect(playerOf(projectState(start, "rival"), "warden").position).toBe(12);
    expect(playerOf(projectState(start, "warden"), "warden").position).toBe(30);
    const { state, events } = roll(start, "warden", 3);
    const seen = projectEvents(events, "rival", state);
    expect(seen.some((event) => event.type === "playerMoved" && event.playerId === "warden")).toBe(false);
  });
});

describe("second review", () => {
  it("keeps scrolls out of Confiscation", () => {
    const start = withPlayers(newGame(BOARD, { themis: "silentVerdict", rival: "poisonedContract" }), {
      themis: { hand: cards("confiscation"), energy: 10 },
      rival: { hand: [scroll(true), scroll(false)] },
    });
    const { state } = play(start, "themis", "c0", { targetId: "rival" });
    expect(playerOf(state, "rival").hand).toHaveLength(2);
  });

  it("shows a cloned Warden as targetable to everyone else", () => {
    const start = withPlayer(newGame(BOARD, { warden: "faceTheft", rival: "doubleCast" }), "warden", {
      warden: { ...NO_WARDEN, shadow: 2, clone: 9 },
    });
    const seen = playerOf(projectState(start, "rival"), "warden");
    expect(seen).toMatchObject({ position: 9, warden: { shadow: 0, clone: null } });
  });

  it("hides a whirlpool pulling an unseen Warden, but not his decoy's walk", () => {
    const start = withPlayer(newGame(BOARD, { warden: "faceTheft", rival: "doubleCast" }), "warden", {
      warden: { ...NO_WARDEN, shadow: 2 },
    });
    const events = [
      { type: "whirlpoolPulled", playerId: "rival", tile: 5, pulled: ["warden"] },
      { type: "cloneWalked", playerId: "warden", die: 2, path: [3, 4] },
    ] as const;
    expect(projectEvents(events, "rival", start).map((event) => event.type)).toEqual(["cloneWalked"]);
  });

  it("never tells the holder which scroll is false, even in a discard", () => {
    const events = [{ type: "cardDiscarded", playerId: "p", card: card("windStep"), hand: [scroll(false)] }] as const;
    const [seen] = projectEvents(events, "p");
    expect(seen?.type === "cardDiscarded" && seen.hand[0]?.scroll?.genuine).toBe(true);
  });
});
