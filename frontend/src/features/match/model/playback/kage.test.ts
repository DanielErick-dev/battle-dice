import { describe, expect, it } from "vitest";
import { CLASSIC_BOARD } from "@/game/domain/board/presets";
import { createGame } from "@/game/domain/core/engine";
import type { GameEvent } from "@/game/domain/core/events";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import { createInitialView } from "../matchView";
import { updateSteps } from "./index";
import { causeOf } from "./kage";

const game = createGame(CLASSIC_BOARD, [{ id: "p1", name: "Kage" }], { seed: 1 });
const awakening: GameEvent = { type: "abilityUsed", playerId: "p1", ability: "ocularAwakening" };
const armour: GameEvent = { type: "armourRaised", playerId: "p1", turns: 2 };
const flames: GameEvent = { type: "flamesLit", playerId: "p1", tiles: [4] };

/** Each step's jutsu, and whether the armour is up by then. */
function played(events: GameEvent[]) {
  let view = createInitialView(game);
  return updateSteps(events, game, DEFAULT_TIMINGS).map((step) => {
    view = step.apply(view);
    return {
      clip: view.fx.conjuring?.clip ?? null,
      armour: view.players[0]!.spectralArmour,
      flames: view.blackFlames.length,
      ms: step.durationMs,
    };
  });
}

describe("Kage's Ocular Awakening", () => {
  it("pulls the Susanoo up part way into her gesture", () => {
    const steps = played([awakening, armour]);
    const at = steps.findIndex(({ clip }) => clip === "summon");
    expect(steps[at]).toMatchObject({ armour: 0, ms: DEFAULT_TIMINGS.summonMs });
    expect(steps[at + 1]).toMatchObject({ armour: 2, ms: DEFAULT_TIMINGS.susanooMs });
  });

  it("lights the black fire as her hand leaves her eye", () => {
    const steps = played([awakening, flames]);
    const at = steps.findIndex(({ clip }) => clip === "ignite");
    expect(steps[at]).toMatchObject({ flames: 0, ms: DEFAULT_TIMINGS.kindleMs });
    expect(steps[at + 1]!.flames).toBe(1);
  });

  it("is over once told, so whatever she does next shows", () => {
    for (const jutsu of [armour, flames]) expect(played([awakening, jutsu]).at(-1)!.clip).toBeNull();
  });

  it("isn't acted out when a card raises the armour", () => {
    expect(played([armour]).every(({ clip }) => clip === null)).toBe(true);
  });
});

describe("Kage's Eternal Eclipse", () => {
  const card = { uid: "c0", cardId: "eternalEclipse" } as const;
  const cast = { type: "cardPlayed", playerId: "p1", card } as GameEvent;

  it("is acted out like the summoning, under the eclipse", () => {
    let view = createInitialView(game);
    const seen = updateSteps([cast, armour], game, DEFAULT_TIMINGS).map((step) => {
      view = step.apply(view);
      return { clip: view.fx.conjuring?.clip ?? null, over: view.fx.eclipse?.playerId, banner: view.effect?.kind };
    });
    expect(seen).toContainEqual({ clip: "summon", over: "p1", banner: "eternalEclipse" });
    expect(seen.at(-1)!.clip).toBeNull();
  });

  it("is acted out with the Alchemist or the Scribe at the table, their passives told in between", () => {
    const passives = [{ type: "condenserFed" }, { type: "inkGained" }] as GameEvent[];
    const events = [cast, ...passives, armour];
    expect(causeOf(events, 3)).toBe(cast);
  });

  it("ends with its armour, and never outlives the match", () => {
    const armoured = { ...game, players: game.players.map((player) => ({ ...player, spectralArmour: 3 })) };
    const after = (events: GameEvent[], state: typeof game, from = createInitialView(game)) =>
      updateSteps(events, state, DEFAULT_TIMINGS).reduce((view, step) => step.apply(view), from);
    const up = after([cast, armour], armoured);
    expect(up.fx.eclipse?.playerId).toBe("p1");
    expect(after([], armoured, up).fx.eclipse).not.toBeNull();
    expect(after([], game, up).fx.eclipse).toBeNull();
    expect(after([{ type: "gameRestarted" }], armoured, up).fx.eclipse).toBeNull();
  });

  it("walks the hypnotised tile by tile, with no portal", () => {
    const pulled: GameEvent = { type: "cardTeleported", playerId: "p1", from: 3, to: 5, path: [4, 5] };
    let view = createInitialView(game);
    const seen = updateSteps([pulled], game, DEFAULT_TIMINGS).map((step) => {
      view = step.apply(view);
      return [view.players[0]!.position, view.effect?.kind, view.fx.entranced !== null];
    });
    expect(seen).toContainEqual([4, "entranced", true]);
    expect(seen).toContainEqual([5, "entranced", true]);
    expect(view.fx.entranced).toBeNull();
  });
});

describe("the Susanoo's Sword and Amaterasu's Breeze", () => {
  const played = (events: GameEvent[]) => {
    let view = createInitialView(game);
    return updateSteps(events, game, DEFAULT_TIMINGS).map((step) => {
      view = step.apply(view);
      return { banner: view.effect?.kind, cut: view.fx.slash !== null, at: view.players[0]!.position, fx: view.fx };
    });
  };

  it("cuts before she walks", () => {
    const cast = { type: "cardPlayed", playerId: "p1", card: { uid: "c0", cardId: "susanooSword" } } as GameEvent;
    const seen = played([cast, { type: "playerMoved", playerId: "p1", path: [2, 3] }]);
    const cut = seen.findIndex((step) => step.cut);
    expect(seen[cut]!.banner).toBe("susanooSword");
    expect(cut).toBeLessThan(seen.findIndex(({ at }) => at === 2));
    expect(seen.find(({ at }) => at === 3)?.cut).toBe(false);
  });

  it("blows on every black fire", () => {
    const seen = played([{ type: "flamesRenewed", playerId: "p1", tiles: [4], turns: 5, burns: 2 }]);
    expect(seen.some(({ banner, fx }) => banner === "amaterasuBreeze" && fx.breeze !== null)).toBe(true);
    expect(seen.at(-1)!.fx.conjuring?.clip).toBeNull();
  });
});
