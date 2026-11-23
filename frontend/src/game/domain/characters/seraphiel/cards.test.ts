import { describe, expect, it } from "vitest";
import { abilityCycle } from "../../abilities/charge";
import type { BoardDefinition } from "../../board/board";
import { CARD_CATALOG } from "../../cards/catalog";
import {
  activate,
  card,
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
import {
  APOCALYPSE_DEPTH,
  ASH_AURA_ENERGY,
  ECHO_EVERY,
  GRACE_FLIGHT_STEP,
  JUDGMENT_STEP,
  PILLAR_BONUS,
  PRAYER_CHARGE,
} from "./cards";

/** Hell through the portal on 20 (tiles 61–78), heaven through the one on 40 (79–96). */
const BOARD: BoardDefinition = {
  size: 60,
  effects: {
    20: { kind: "portal", to: 25, realm: "infernal" },
    40: { kind: "portal", to: 45, realm: "celestial" },
  },
};
const HELL = 61;
const HEAVEN = 79;

const duel = () => newGame(BOARD, { hero: "seraphielBlessing", rival: "doubleCast" });
const holding = (state: GameState, ...ids: Parameters<typeof cards>) =>
  withPlayer(state, "hero", { hand: cards(...ids), energy: 10 });
const fallen = (state: GameState) => withPlayer(state, "hero", { ability: "hellsDrag" });

describe("Celestial Echo (passive)", () => {
  it(`every ${ECHO_EVERY}rd use of his blessing lets him double a blessing or copy a heaven card`, () => {
    let state = duel();
    for (let use = 1; use <= ECHO_EVERY; use++) {
      state = activate(readyAbility(state, "hero"), "hero").state;
    }
    const hero = playerOf(state, "hero");
    expect(hero.seraph.echo).toBe(true);
    const withRelic = withPlayer(state, "hero", { hand: [card("ascension")] });
    const copied = send(withRelic, { type: "echoBlessing", playerId: "hero", cardUid: "test:ascension" }).state;
    expect(playerOf(copied, "hero").hand.filter((held) => held.cardId === "ascension")).toHaveLength(2);
    expect(playerOf(copied, "hero").seraph.echo).toBe(false);
    expectRuleError(() => send(duel(), { type: "echoBlessing", playerId: "hero", blessing: "wings" }), "NO_ECHO");
  });

  it("in heaven, his blessing lets him pick", () => {
    const up = withPlayer(readyAbility(duel(), "hero"), "hero", { position: HEAVEN + 2 });
    const { state } = activate(up, "hero");
    expect(state.pendingGrace).toMatchObject({ playerId: "hero", offer: "blessing" });
  });
});

describe("the angel's cards", () => {
  it(`Swift Prayer: +${PRAYER_CHARGE} charge`, () => {
    const { state } = play(holding(duel(), "swiftPrayer"), "hero", "c0");
    expect(playerOf(state, "hero").abilityCharge).toBe(1 + PRAYER_CHARGE);
  });

  it(`Flight of Grace: ${GRACE_FLIGHT_STEP} tiles per heaven card in any hand`, () => {
    const start = withPlayers(holding(duel(), "graceFlight", "ascension"), {
      hero: { position: 2 },
      rival: { hand: [card("celestialLight")] },
    });
    expect(playerOf(play(start, "hero", "c0").state, "hero").position).toBe(2 + 2 * GRACE_FLIGHT_STEP);
  });

  it("Firmament Portal: straight to the heaven portal ahead and up through it", () => {
    const start = withPlayer(holding(duel(), "firmamentPortal"), "hero", { position: 30 });
    expect(playerOf(play(start, "hero", "c0").state, "hero").position).toBe(HEAVEN);
    expectRuleError(
      () => play(withPlayer(holding(duel(), "firmamentPortal"), "hero", { position: 45 }), "hero", "c0"),
      "NO_HEAVEN_AHEAD",
    );
  });

  it(`Pillar of Holy Light: a blessing, and +${PILLAR_BONUS} on rolls while one lasts`, () => {
    const pillar = play(withPlayer(holding(duel(), "holyPillar"), "hero", { position: 2 }), "hero", "c0").state;
    const hero = playerOf(pillar, "hero");
    expect(hero.blessings).toHaveLength(1);
    expect(hero.seraph.pillar).toBe(true);
    const wings = hero.blessings[0]?.kind === "wings" ? 2 : 0;
    expect(playerOf(roll(pillar, "hero", 1).state, "hero").position).toBe(2 + 1 + PILLAR_BONUS + wings);
  });

  it("Seraph's Judgment: his blessings doubled, two picked given twice, a leap per opponent in heaven", () => {
    const start = withPlayers(holding(duel(), "seraphJudgment"), {
      hero: { position: 2, blessings: [{ kind: "spring", turnsLeft: 3, fresh: false }] },
      rival: { position: HEAVEN + 1 },
    });
    const { state } = play(start, "hero", "c0", { blessings: ["halo", "inspiration"] });
    const kinds = playerOf(state, "hero")
      .blessings.map((blessing) => blessing.kind)
      .sort();
    expect(kinds).toEqual(["halo", "halo", "inspiration", "inspiration", "spring", "spring"]);
    expect(playerOf(state, "hero").position).toBeGreaterThanOrEqual(2 + JUDGMENT_STEP);
  });
});

describe("the Fall swaps his deck", () => {
  it("burns the angel's cards and shuffles the fallen ones in", () => {
    const start = withPlayer(duel(), "hero", { position: 18, hand: cards("swiftPrayer", "windStep") });
    const fell = roll(start, "hero", 2).state;
    const hero = playerOf(fell, "hero");
    expect(hero.ability).toBe("hellsDrag");
    const own = [...hero.hand, ...hero.deck, ...hero.discard].map((held) => CARD_CATALOG[held.cardId].exclusive);
    expect(own).not.toContain("seraphielBlessing");
    expect(own.filter((exclusive) => exclusive === "hellsDrag")).toHaveLength(5);
  });
});

describe("the Fallen Angel's cards", () => {
  it(`Dark Rite: +${PRAYER_CHARGE} on Hell's Drag`, () => {
    const { state } = play(fallen(holding(duel(), "darkRite")), "hero", "c0");
    expect(playerOf(state, "hero").abilityCharge).toBe(1 + PRAYER_CHARGE);
  });

  it("Celestial Desecration burns every heaven card in the target's hand", () => {
    const start = withPlayer(fallen(holding(duel(), "celestialDesecration")), "rival", {
      hand: [card("ascension", "a"), card("windStep", "w")],
    });
    const { state } = play(start, "hero", "c0", { targetId: "rival" });
    expect(playerOf(state, "rival").hand.map((held) => held.cardId)).toEqual(["windStep"]);
  });

  it("Rift of the Abyss sends the target to hell, his own drag untouched", () => {
    const start = withPlayer(fallen(holding(duel(), "abyssRift")), "hero", { abilityCharge: 3 });
    const { state } = play(start, "hero", "c0", { targetId: "rival" });
    expect(playerOf(state, "rival").position).toBe(HELL);
    expect(playerOf(state, "hero").abilityCharge).toBe(3);
  });

  it(`Aura of Ashes: everyone near loses ${ASH_AURA_ENERGY} energy and a card to hell's curse`, () => {
    const start = withPlayers(fallen(holding(duel(), "ashAura")), {
      hero: { position: 10 },
      rival: { position: 15, energy: 5, hand: cards("windStep") },
    });
    const { state, events } = play(start, "hero", "c0");
    expect(playerOf(state, "rival")).toMatchObject({ energy: 5 - ASH_AURA_ENERGY, hand: [] });
    expect(eventsOfType(events, "ashAura")).toHaveLength(1);
  });

  it(`Apocalypse Fall: everyone into hell ${APOCALYPSE_DEPTH} deeper, and gates open behind him`, () => {
    const start = withPlayers(fallen(holding(duel(), "apocalypseFall")), {
      hero: { position: 2 },
      rival: { position: 30 },
    });
    const fell = play(start, "hero", "c0").state;
    expect(playerOf(fell, "rival")).toMatchObject({ position: HELL, moveDebt: APOCALYPSE_DEPTH });
    const walked = roll(fell, "hero", 4).state;
    expect(walked.hellGates).toEqual([{ tile: 5, owner: "hero" }]);
    const caught = withPlayer(onTurnOf(walked, "rival"), "rival", { position: 3, moveDebt: 0, realmEntry: null });
    expect(playerOf(roll(caught, "rival", 2).state, "rival").position).toBe(HELL);
  });
});

it("charges Hell's Drag on its long cycle still", () => {
  expect(abilityCycle("hellsDrag")).toBe(7);
});
