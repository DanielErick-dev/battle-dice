import { describe, expect, it } from "vitest";
import { CLASSIC_BOARD } from "@/game/domain/board/presets";
import { createGame } from "@/game/domain/core/engine";
import type { GameEvent } from "@/game/domain/core/events";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import { createInitialView } from "../matchView";
import { updateSteps } from "./index";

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
