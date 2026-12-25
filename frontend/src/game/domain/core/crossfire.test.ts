import { describe, expect, it } from "vitest";
import {
  activate,
  card,
  eventsOfType,
  newGame,
  play,
  playerOf,
  readyAbility,
  roll,
  send,
  withPlayer,
  withPlayers,
  withTileEffect,
} from "../testing";
import { CARD_CATALOG, type CardId } from "../cards/catalog";
import { projectEvents, projectState } from "./projection";
import { isHiddenCard } from "./hidden";
import { GameRuleError } from "./errors";
import { createGame } from "./engine";
import type { AbilityId } from "../abilities/ability";
import type { BoardDefinition } from "../board/board";
import type { GameState, Player } from "./state";

// Characters' powers meeting each other: every case here once went wrong.

const BOARD: BoardDefinition = { size: 60, effects: { 50: { kind: "portal", to: 55, realm: "infernal" } } };
const CHARMED = { by: "her", rounds: 3, dizzy: false };
const LOVE = { enchantress: { loveShield: card("loveShield", "ls") } };

describe("the Love Shield turns the whole attack", () => {
  const table = (foe: AbilityId) =>
    withPlayers(newGame(BOARD, { foe, her: "crimsonBall", decoy: "doubleCast" }), {
      foe: { position: 10 },
      her: { position: 30, ...LOVE },
      decoy: { position: 20, charm: CHARMED },
    });

  it("Cronos's bent time falls on the decoy", () => {
    const { state } = activate(readyAbility(table("timeWarp"), "foe"), "foe", { targetId: "her", power: "halt" });
    expect(playerOf(state, "her").skipTurns).toBe(0);
    expect(playerOf(state, "decoy").skipTurns).toBeGreaterThan(0);
  });

  it("the Scribe's contract is signed by the decoy", () => {
    const { state } = activate(readyAbility(table("poisonedContract"), "foe"), "foe", { targetId: "her" });
    const scrolls = (id: string) => playerOf(state, id).hand.filter((held) => held.scroll).length;
    expect([scrolls("her"), scrolls("decoy")]).toEqual([0, 2]);
  });

  it("the Jester's bet stops at the decoy's armour", () => {
    const start = withPlayers(table("cardGamble"), {
      foe: { energy: 5, hand: [card("windStep", "stake")] },
      decoy: { spectralArmour: 2, energy: 5, hand: [card("windStep", "d1"), card("windStep", "d2")] },
    });
    const { state, events } = activate(readyAbility(start, "foe"), "foe", { targetId: "her" }, [5]);
    expect(playerOf(state, "decoy")).toMatchObject({ energy: 5, hand: playerOf(start, "decoy").hand });
    expect(eventsOfType(events, "abilityBlocked")).toHaveLength(1);
  });

  it("the Jester's bet can fall on his own partner", () => {
    const seat = (id: string, team: number, ability: AbilityId | null) => ({ id, name: id, ability, team });
    const duos = createGame(
      BOARD,
      [seat("foe", 0, "cardGamble"), seat("mate", 0, null), seat("her", 1, "crimsonBall"), seat("other", 1, null)],
      { seed: 7 },
    );
    const start = withPlayers(duos, {
      foe: { position: 10, energy: 5, hand: [card("windStep", "stake")] },
      her: { position: 30, ...LOVE },
      other: { position: 12, energy: 5, hand: [card("windStep", "o1"), card("windStep", "o2")] },
      mate: { position: 20, energy: 5, charm: CHARMED, hand: [card("windStep", "m1"), card("windStep", "m2")] },
    });
    const { state } = activate(readyAbility(start, "foe"), "foe", { targetId: "her" }, [5]);
    expect(playerOf(state, "other").hand).toHaveLength(2);
    expect(playerOf(state, "mate").hand).toHaveLength(0);
  });
});

describe("Cursed Hand Spasm", () => {
  const spasm = (victim: AbilityId | null, held: CardId, patch: Partial<Player> = {}) =>
    withPlayers(newGame(BOARD, { scribe: "poisonedContract", victim }), {
      scribe: { position: 10, energy: 10, hand: [card("cursedHandSpasm", "sp"), card("windStep", "own")] },
      victim: { position: 20, energy: 0, hand: [card(held, "v")], ...patch },
    });
  const cast = (state: GameState, seed = 7) =>
    send(state, { type: "playCard", playerId: "scribe", cardUid: "sp", targetId: "victim" }, [3], seed);

  it("gives the Scribe neither the victim's extra turn nor their coin's free card", () => {
    const steps = withTileEffect(spasm(null, "windStep"), 23, { kind: "extraTurn" });
    expect(cast(steps).state.bonusTurn).toBe(false);
    for (let seed = 1; seed <= 6; seed++)
      expect(cast(spasm("cardGamble", "coinToss"), seed).state.cardsPlayedThisTurn).toBe(1);
  });

  it("a Seraphiel forced onto a blessing gets it himself", () => {
    const start = withTileEffect(spasm("seraphielBlessing", "windStep"), 23, { kind: "blessing", blessing: "wings" });
    const { state } = cast(start);
    expect(state.pendingGrace).toBeNull();
    expect(playerOf(state, "victim").blessings.map(({ kind }) => kind)).toEqual(["wings"]);
    expect(playerOf(state, "scribe").blessings).toEqual([]);
  });

  it("never asks the Scribe to swallow what Zarek stepped on", () => {
    const start = withTileEffect(spasm("theVoid", "windStep", { abilityCharge: 4 }), 23, { kind: "trap", to: 21 });
    const { state } = cast(start);
    expect(state.pendingWard).toBeNull();
    expect(playerOf(state, "victim").position).toBe(21);
  });

  const owners = Object.values(CARD_CATALOG).filter((definition) => !definition.token);
  it.each(owners.map(({ id, exclusive }) => [id, exclusive] as const))("can force %s without breaking", (id, own) => {
    for (const seed of [1, 2, 3]) {
      expect(() => cast(spasm(own === "poisonedContract" ? null : (own ?? null), id), seed)).not.toThrow();
    }
  });
});

describe("the Alchemist's trades", () => {
  const trade = (foe: AbilityId, held: CardId, patch: Partial<Player>) =>
    withPlayers(newGame(BOARD, { alchemist: "grandInversion", foe }), {
      alchemist: { position: 20, energy: 10, hand: [card(held, "e")] },
      foe: { position: 30, ...patch },
    });

  it("Zarek, off his turn, takes the harm instead of the Alchemist being asked", () => {
    const start = withTileEffect(trade("theVoid", "strictEquivalence", { abilityCharge: 4 }), 20, {
      kind: "trap",
      to: 12,
    });
    const { state } = play(start, "alchemist", "e", { targetId: "foe" });
    expect(state.pendingWard).toBeNull();
    expect(playerOf(state, "foe").position).toBe(12);
  });

  it.each(["strictEquivalence", "polarityContamination"] as const)(
    "%s turned back by Themis is spent, never refused",
    (held) => {
      let start = trade("silentVerdict", held, { abilityCharge: 4 });
      start = withTileEffect(withTileEffect(start, 20, { kind: "skipTurn" }), 34, { kind: "extraTurn" });
      const { state, events } = play(start, "alchemist", "e", { targetId: "foe" });
      expect(eventsOfType(events, "verdictPassed")).toHaveLength(1);
      expect(playerOf(state, "alchemist").hand).toEqual([]);
    },
  );

  it("a target with no gift ahead is refused before anything is paid", () => {
    const start = trade("doubleCast", "polarityContamination", {});
    expect(() => play(start, "alchemist", "e", { targetId: "foe" })).toThrow(new GameRuleError("NO_GIFT_TILE_AHEAD"));
  });
});

describe("snow and the Crimson Witch", () => {
  const table = () => ({
    ...withPlayers(newGame(BOARD, { fairy: "fairyBloom", witch: "levitation" }), {
      fairy: { position: 5, energy: 10, hand: [card("slipperyTrack", "slide")] },
      witch: { position: 20 },
    }),
    enchantedTiles: [{ tile: 22, owner: "fairy" }],
  });

  const landing = (levitating: number) =>
    roll({ ...withPlayers(table(), { witch: { position: 20, levitating } }), currentPlayerIndex: 1 }, "witch", 2).state;

  it("she floats over it only while levitating", () => {
    expect(playerOf(landing(1), "witch")).toMatchObject({ position: 22, skipTurns: 0, snowbound: null });
    expect(playerOf(landing(0), "witch")).toMatchObject({ position: 22, snowbound: { owner: "fairy" } });
  });

  it("but the Slippery Track throws her into it and she freezes, even levitating", () => {
    const floating = withPlayers(table(), { witch: { position: 20, levitating: 2 } });
    const { state } = play(floating, "fairy", "slide", { targetId: "witch" });
    expect(playerOf(state, "witch")).toMatchObject({ position: 22, snowbound: { owner: "fairy" } });
  });
});

describe("other crossings", () => {
  it("an Enchanted Kiss returned by Themis charms nobody", () => {
    const start = withPlayers(newGame(BOARD, { her: "crimsonBall", themis: "silentVerdict" }), {
      her: { position: 10, energy: 10, hand: [card("enchantedKiss", "kiss")] },
      themis: { position: 20, abilityCharge: 4 },
    });
    const { state } = play(start, "her", "kiss", { targetId: "themis" });
    expect(state.players.map(({ charm }) => charm)).toEqual([null, null]);
  });

  it("new armour never shortens a longer one", () => {
    const start = withPlayer(newGame(BOARD, { a: null, b: null }), "a", {
      energy: 10,
      hand: [card("heavenlyAegis", "aegis")],
      spectralArmour: 20,
    });
    expect(playerOf(play(start, "a", "aegis").state, "a").spectralArmour).toBe(20);
  });

  it("ice crystals rise ahead of someone back from a realm too", () => {
    const start = withPlayers(newGame(BOARD, { bjorn: "untamed", foe: null }), {
      bjorn: { position: 5, energy: 10, hand: [card("glacialPunch", "punch")] },
      foe: { position: 20, realmEntry: { portal: 50, exit: 55 } },
    });
    expect(play(start, "bjorn", "punch").state.crystals.map(({ tile }) => tile)).toEqual([21, 22, 23, 24, 25]);
  });

  it("a rival's secret card stays secret on the discard pile and when it is blocked", () => {
    const start = withPlayers(newGame(BOARD, { jester: "cardGamble", foe: null }), {
      jester: { position: 5, energy: 10, hand: [card("bluff", "b")] },
      foe: { position: 9, spectralArmour: 3 },
    });
    const { state, events } = play(start, "jester", "b", { targetId: "foe" });
    const [pile] = playerOf(projectState(state, "foe"), "jester").discard;
    expect(pile && isHiddenCard(pile)).toBe(true);
    expect(JSON.stringify(projectEvents(events, "foe"))).not.toContain('"bluff"');
    expect(playerOf(projectState(state, "jester"), "jester").discard[0]?.cardId).toBe("bluff");
  });
});
