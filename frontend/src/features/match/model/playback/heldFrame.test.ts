import { describe, expect, it } from "vitest";
import { CLASSIC_BOARD } from "@/game/domain/board/presets";
import { createGame } from "@/game/domain/core/engine";
import type { GameEvent } from "@/game/domain/core/events";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import { createInitialView } from "../matchView";
import { eventToSteps, updateSteps } from ".";

const state = createGame(
  CLASSIC_BOARD,
  [
    { id: "p1", name: "Aria" },
    { id: "p2", name: "Bento" },
  ],
  { seed: 1 },
);

/** What each step of `event` leaves held, with how long it lasts. */
function played(event: GameEvent) {
  let view = createInitialView(state);
  return updateSteps([event], state, DEFAULT_TIMINGS)
    .slice(0, -1)
    .map((step) => {
      view = step.apply(view);
      return { held: view.fx.held !== null, ms: step.durationMs, effect: view.effect?.kind ?? null };
    });
}

const HELD = DEFAULT_TIMINGS.heldFrameMs;

describe("held frame before a blow", () => {
  it("stops just before the blast shows", () => {
    const steps = played({ type: "empPulsed", playerId: "p1", victims: ["p2"] });
    expect(steps[0]).toEqual({ held: true, ms: HELD, effect: null });
    expect(steps[1]).toMatchObject({ held: false, effect: "emp" });
  });

  it("splits a windup where the fists land, without making it any shorter", () => {
    const event: GameEvent = { type: "hotBloodBurst", playerId: "p1", flames: 2, targetIds: ["p2"], tiles: 2 };
    const steps = played(event);
    expect(steps.map((step) => step.held)).toEqual([false, true, false]);
    const own = eventToSteps(event, DEFAULT_TIMINGS).reduce((sum, step) => sum + step.durationMs, 0);
    expect(steps.reduce((sum, step) => sum + step.ms, 0)).toBe(own + HELD);
  });

  it("holds the old man on his crouch, but never a plain walk", () => {
    const dash = played({ type: "playerMoved", playerId: "p1", path: [2, 3], dash: true });
    expect(dash.slice(0, 3)).toMatchObject([{ ms: DEFAULT_TIMINGS.dashLaunchMs }, { held: true }, { held: false }]);
    expect(played({ type: "playerMoved", playerId: "p1", path: [2, 3] }).some((step) => step.held)).toBe(false);
  });
});
