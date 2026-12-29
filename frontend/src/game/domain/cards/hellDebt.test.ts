import { describe, expect, it } from "vitest";
import type { BoardDefinition } from "../board/board";
import { abilityCycle } from "../abilities/charge";
import type { GameState, Player } from "../core/state";
import {
  card,
  cards,
  eventsOfType,
  expectRuleError,
  hasEvent,
  newGame,
  play,
  playerOf,
  roll,
  withPlayers,
} from "../testing";
import { cardsOfLevel, DIVINE_CARDS } from "./catalog";
import { DEBT_PUSH, WOUND_ENERGY, type HellWound } from "./hellDebt";
import { STARTING_HAND } from "./hand";

const BOARD: BoardDefinition = { size: 60, effects: { 35: { kind: "portal", to: 45, realm: "infernal" } } };
const PLAIN: BoardDefinition = { size: 60, effects: {} };

const debtor = (me: Partial<Player> = {}, foe: Partial<Player> = {}): GameState =>
  withPlayers(newGame(PLAIN, { me: "doubleCast", foe: "doubleCast" }), {
    me: { position: 10, energy: 5, hand: [card("hellDebt", "debt")], hellWounds: ["card", "energy", "turn"], ...me },
    foe: { position: 20, ...foe },
  });
const cast = (state: GameState) => play(state, "me", "debt", { targetId: "foe" });
const marked = (wounds: readonly HellWound[], foe: Partial<Player> = {}): GameState => ({
  ...debtor({}, { soulMark: { by: "me", wounds }, hand: cards("windStep"), energy: 6, position: 20, ...foe }),
  currentPlayerIndex: 1,
});
const foeRolls = (state: GameState) => roll(state, "foe", 1);

describe("the tally of hell", () => {
  const hell = newGame(BOARD, { me: null }).board.tracks[0];
  const stopOn = (matches: (state: GameState, tile: number) => boolean) => {
    const start = newGame(BOARD, { me: "doubleCast", foe: "doubleCast" });
    const index = hell?.tiles.findIndex((tile, at) => at > 0 && matches(start, tile)) ?? -1;
    const from = hell?.tiles[index - 1] ?? 0;
    const state = withPlayers(start, { me: { position: from, realmEntry: { portal: 35, exit: 45 }, energy: 4 } });
    return playerOf(roll(state, "me", 1).state, "me").hellWounds;
  };
  const effectOf = (state: GameState, tile: number) => state.board.tiles[tile - 1]?.effect;

  it("writes down each turn, card and energy hell takes", () => {
    expect(stopOn((state, tile) => effectOf(state, tile)?.kind === "skipTurn")).toEqual(["turn"]);
    for (const [curse, wound] of [
      ["discard", "card"],
      ["drain", "energy"],
    ] as const)
      expect(
        stopOn((state, tile) => {
          const effect = effectOf(state, tile);
          return effect?.kind === "curse" && effect.curse === curse;
        }),
      ).toEqual([wound]);
  });

  it("leaves out what is lost anywhere else", () => {
    const board: BoardDefinition = { size: 60, effects: { 12: { kind: "skipTurn" } } };
    const state = withPlayers(newGame(board, { me: null, foe: null }), { me: { position: 10 } });
    expect(playerOf(roll(state, "me", 2).state, "me").hellWounds).toEqual([]);
  });

  it("the card lies on one tile of hell, a plain draw with nobody to aim it at", () => {
    const start = newGame(BOARD, { me: null });
    const lies = hell?.tiles.filter((tile) => {
      const effect = effectOf(start, tile);
      return effect?.kind === "card" && effect.cardId === "hellDebt";
    });
    expect(lies).toHaveLength(1);
    const state = withPlayers(start, { me: { position: (lies?.[0] ?? 0) - 1, realmEntry: { portal: 35, exit: 45 } } });
    const { hand } = playerOf(roll(state, "me", 1).state, "me");
    expect(hand).toHaveLength(STARTING_HAND + 1);
    expect(hand.some(({ cardId }) => cardId === "hellDebt")).toBe(false);
  });

  it("is no relic of heaven, nor a card that comes up by lot", () => {
    expect(DIVINE_CARDS).not.toContain("hellDebt");
    for (const level of [1, 2, 3, 4, 5]) expect(cardsOfLevel(level, { withOpponents: true })).not.toContain("hellDebt");
  });
});

describe("casting Hell's Debt", () => {
  it("passes the whole tally on for 3 energy and takes nothing at once", () => {
    const start = debtor();
    const { state } = cast(start);
    expect(playerOf(state, "me")).toMatchObject({ energy: 2, hellWounds: [] });
    const { hand, energy, skipTurns } = playerOf(start, "foe");
    expect(playerOf(state, "foe")).toMatchObject({
      soulMark: { by: "me", wounds: ["card", "energy", "turn"] },
      hand,
      energy,
      skipTurns,
    });
    expectRuleError(() => cast(debtor({ energy: 2 })), "NOT_ENOUGH_ENERGY");
  });

  it.each<[string, Partial<Player>]>([
    ["the Susanoo", { ability: "ocularAwakening", spectralArmour: 2 }],
    ["the Aegis", { divineAegis: 2 }],
    ["Untamed", { untamed: 1 }],
  ])("is lost on %s", (_, ward) => {
    const { state, events } = cast(debtor({}, ward));
    expect(hasEvent(events, "cardBlocked")).toBe(true);
    expect(playerOf(state, "foe").soulMark).toBeNull();
  });

  it("is lost at the Enchantress by someone she charmed", () => {
    const charm = { by: "foe", rounds: 2, dizzy: false };
    const { state } = cast(debtor({ charm }, { ability: "crimsonBall" }));
    expect(playerOf(state, "foe").soulMark).toBeNull();
  });

  it("turned by Themis marks whoever cast it, twice over", () => {
    const themis = { ability: "silentVerdict", abilityCharge: abilityCycle("silentVerdict") } as const;
    const { state } = cast(debtor({ hellWounds: ["energy"] }, themis));
    expect(playerOf(state, "me").soulMark?.wounds).toEqual(["energy", "energy"]);
    expect(playerOf(state, "foe").soulMark).toBeNull();
  });
});

describe("paying Hell's Debt", () => {
  it("takes one wound at the end of each of their turns, in the order hell gave them", () => {
    const first = foeRolls(marked(["energy", "card", "turn"]));
    expect(playerOf(first.state, "foe")).toMatchObject({
      energy: 6 - WOUND_ENERGY,
      soulMark: { wounds: ["card", "turn"] },
    });
    const second = foeRolls(
      withPlayers({ ...first.state, currentPlayerIndex: 1 }, { foe: { hand: cards("windStep") } }),
    );
    expect(playerOf(second.state, "foe")).toMatchObject({ hand: [], soulMark: { wounds: ["turn"] } });
    const third = foeRolls({ ...second.state, currentPlayerIndex: 1 });
    expect(playerOf(third.state, "foe")).toMatchObject({ skipTurns: 1, soulMark: null });
  });

  it("goes on under any protection raised afterwards", () => {
    const { state } = foeRolls(marked(["energy"], { spectralArmour: 3, divineAegis: 3, untamed: 3, shielded: true }));
    expect(playerOf(state, "foe")).toMatchObject({ energy: 6 - WOUND_ENERGY, shielded: true });
  });

  it.each<[HellWound, Partial<Player>]>([
    ["card", { hand: [] }],
    ["energy", { energy: 0 }],
  ])("throws them back with no %s to give, the tile there left alone", (wound, broke) => {
    const start = marked([wound], broke);
    const back = 21 - DEBT_PUSH;
    const { state, events } = foeRolls(start);
    expect(playerOf(state, "foe")).toMatchObject({ position: back, soulMark: null, skipTurns: 0 });
    expect(eventsOfType(events, "playerPushed")).toHaveLength(1);
  });

  it("leaves whoever a frog swallowed where they are", () => {
    const { state } = foeRolls(marked(["card"], { hand: [], swallowed: { beastId: "frog", back: 10 } }));
    expect(playerOf(state, "foe").position).toBe(21);
  });

  it("waits out the turns they lose", () => {
    const first = foeRolls(marked(["turn", "energy"]));
    const { state } = roll(first.state, "me", 1);
    expect(playerOf(state, "foe")).toMatchObject({ skipTurns: 0, energy: 6, soulMark: { wounds: ["energy"] } });
  });
});
