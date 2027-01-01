import { describe, expect, it } from "vitest";
import type { AbilityId } from "../abilities/ability";
import type { CardId } from "../cards/catalog";
import type { GameState } from "../core/state";
import {
  activate,
  cards,
  draftOf,
  expectRuleError,
  newGame,
  play,
  playerOf,
  readyAbility,
  roll,
  send,
  withPlayers,
} from "../testing";
import type { BoardDefinition } from "./board";
import { coverOf } from "./cover";

// Only what lies on top of a tile counts: the harm, the gift or the portal beneath is out of every card's reach.

const TRAP = 12;
const GIFT = 24;
const PORTAL = 34;
const BOARD: BoardDefinition = {
  size: 120,
  effects: {
    [TRAP]: { kind: "trap", to: 8 },
    [GIFT]: { kind: "blessing", blessing: "energy" },
    [PORTAL]: { kind: "portal", to: 40 },
  },
};

/** Everything that can lie over a tile, each laid by the rival. */
const COVERS: readonly [string, (tile: number) => Partial<GameState>][] = [
  ["black fire", (tile) => ({ blackFlames: [{ tile, owner: "foe", turnsLeft: 5, burnsLeft: 2 }] })],
  ["scarlet fire", (tile) => ({ scarletFlames: [{ tile, owner: "foe", turnsLeft: 2 }] })],
  ["snow", (tile) => ({ enchantedTiles: [{ tile, owner: "foe" }] })],
  ["winter's ice", (tile) => ({ winter: { owner: "foe", frontier: 1, iced: [tile] } })],
  ["a seal", (tile) => ({ seals: [{ tile, owner: "foe", kind: "flesh" }] })],
  [
    "a mark of the Void",
    (tile) => ({ voidScars: [{ tile, owner: "foe", harm: { kind: "trap", back: 4 }, doubled: false }] }),
  ],
];

function table(hero: AbilityId, card: CardId | null, laid: Partial<GameState>, at = 10): GameState {
  const start = newGame(BOARD, { hero, foe: null });
  return withPlayers(
    { ...start, hiddenTraps: [], ...laid },
    { hero: { position: at, energy: 10, hand: card ? cards(card) : [] }, foe: { position: 20, energy: 10, hand: [] } },
  );
}

describe.each(COVERS)("under %s", (_, over) => {
  it("there is one answer: covered", () => {
    expect(coverOf(table("theVoid", null, {}), TRAP)).toBeNull();
    expect(coverOf(table("theVoid", null, over(TRAP)), TRAP)).not.toBeNull();
  });

  it("the Hungry Rift doesn't see a trap", () => {
    expect(playerOf(play(table("theVoid", "hungryRift", {}), "hero", "c0").state, "hero").zarek.hold).toHaveLength(1);
    expectRuleError(() => play(table("theVoid", "hungryRift", over(TRAP)), "hero", "c0"), "NO_HARM_AHEAD");
  });

  it("nor do the Hands from the Grave", () => {
    expectRuleError(() => play(table("raiseDead", "graveHands", over(TRAP)), "hero", "c0"), "NO_TRAP_TO_PULL_TO");
  });

  it("nor the Alchemist, under her feet or ahead", () => {
    const step = (laid: Partial<GameState>) => play(table("grandInversion", "catalyticStep", laid), "hero", "c0");
    expect(playerOf(step({}).state, "hero").position).toBe(16);
    expectRuleError(() => step(over(TRAP)), "NO_HARM_TILE_AHEAD");
    const trade = (laid: Partial<GameState>) =>
      play(table("grandInversion", "strictEquivalence", laid, TRAP), "hero", "c0", { targetId: "foe" });
    expectRuleError(() => trade(over(TRAP)), "NOT_ON_HARM_TILE");
  });

  it("she can't spoil a gift that isn't there", () => {
    const spoil = (laid: Partial<GameState>) =>
      play(table("grandInversion", "polarityContamination", laid), "hero", "c0", { targetId: "foe" });
    expect(playerOf(spoil({}).state, "foe").position).toBe(GIFT);
    expectRuleError(() => spoil(over(GIFT)), "NO_GIFT_TILE_AHEAD");
  });

  it("the Mystic Gate goes past a portal", () => {
    expectRuleError(() => play(table("theVoid", "mysticGate", over(PORTAL)), "hero", "c0"), "NO_PORTAL_AHEAD");
  });

  it("the Void sets nothing down", () => {
    const start = table("theVoid", null, over(30));
    const held = { zarek: { ...playerOf(start, "hero").zarek, hold: [{ kind: "snow" as const }] } };
    const state = withPlayers(start, { hero: held });
    expectRuleError(() => send(state, { type: "placeVoid", playerId: "hero", index: 0, tile: 30 }), "INVALID_VOID");
  });
});

describe("whoever a seal doesn't touch", () => {
  const sealed = (ability: AbilityId | null, tile: number) => {
    const start = newGame(BOARD, { scribe: "poisonedContract", alchemist: ability });
    return withPlayers(
      { ...start, hiddenTraps: [], seals: [{ tile, owner: "scribe", kind: "flesh" }] },
      { scribe: { position: tile - 1, energy: 0 }, alchemist: { position: 60 } },
    );
  };

  it("still has the tile beneath: a gift, turned or not", () => {
    expect(playerOf(roll(sealed(null, GIFT), "scribe", 1).state, "scribe").energy).toBeGreaterThan(0);
    const turned: GameState = { ...sealed("grandInversion", GIFT), inversion: { owner: "alchemist", turnsLeft: 2 } };
    expect(playerOf(roll(turned, "scribe", 1).state, "scribe").energy).toBe(0);
  });

  it("or a hidden trap, which springs", () => {
    const state: GameState = { ...sealed(null, 30), hiddenTraps: [30] };
    expect(playerOf(roll(state, "scribe", 1).state, "scribe").position).toBeLessThan(30);
  });
});

it("Arrow Rain pins no trap under something else", () => {
  const { state } = activate(readyAbility(table("arrowRain", null, COVERS[0]![1](TRAP)), "hero"), "hero", {
    volley: "traps",
  });
  expect(state.pinnedTraps).not.toContain(TRAP);
  expect(draftOf(state).blackFlames).toHaveLength(1);
});
