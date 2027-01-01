import { describe, expect, it } from "vitest";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import type { GameEvent } from "@/game/domain/core/events";
import { cards, eventsOfType, newGame, play, withPlayers } from "@/game/domain/testing";
import { createInitialView, type MatchView } from "../matchView";
import { updateSteps } from "./index";

const SEATS = {
  auric: "abyssalDominion",
  a: "doubleCast",
  b: "doubleCast",
  c: "doubleCast",
  d: "doubleCast",
  e: "doubleCast",
  f: "doubleCast",
  g: "doubleCast",
} as const;
const RIVALS = ["a", "b", "c", "d", "e", "f", "g"] as const;

/** The Deluge with everyone on dry land, seven rivals at the table. */
function deluge() {
  const spread = Object.fromEntries(RIVALS.map((id, index) => [id, { position: 30 + index * 10 }]));
  const start = {
    ...withPlayers(newGame({ size: 120, effects: {} }, SEATS), {
      auric: { position: 5, hand: cards("sunkenDeluge"), energy: 10 },
      ...spread,
    }),
    floodedTiles: [25, 65],
  };
  return { start, ...play(start, "auric", "c0") };
}

function viewsOf(view: MatchView, steps: ReturnType<typeof updateSteps>): MatchView[] {
  return steps.map((step) => (view = step.apply(view)));
}

describe("what happens to several players at once", () => {
  it("plays the Deluge on seven rivals in under 25 s, each of its notices shown once", () => {
    const { start, state, events } = deluge();
    const steps = updateSteps(events, state, DEFAULT_TIMINGS);
    expect(steps.reduce((sum, step) => sum + step.durationMs, 0)).toBeLessThan(25_000);

    const views = viewsOf(createInitialView(start), steps);
    const shown = (kind: string) => [...new Set(views.map((view) => view.effect))].filter((one) => one?.kind === kind);
    expect(eventsOfType(events, "whirlpoolPulled").length).toBeGreaterThan(1);
    expect(shown("whirlpool")).toMatchObject([{ count: eventsOfType(events, "whirlpoolPulled").length }]);
    expect(shown("soaked")).toMatchObject([{ count: eventsOfType(events, "playerSoaked").length }]);
    expect(shown("skipTurn")).toMatchObject([{ count: RIVALS.length }]);
  });

  it("leaves everyone where the rules did before the closing sync, and logs every event", () => {
    const { start, state, events } = deluge();
    const views = viewsOf(createInitialView(start), updateSteps(events, state, DEFAULT_TIMINGS));
    const seats = (players: MatchView["players"]) =>
      players.map(({ id, position, skipTurns, soakedBy }) => ({ id, position, skipTurns, soakedBy }));
    expect(seats(views.at(-2)?.players ?? [])).toEqual(seats(state.players));
    expect(views.at(-1)?.log.map((entry) => entry.event)).toEqual(events);
  });

  it("keeps a single lost turn, and turns lost to the board, one by one", () => {
    const { start } = deluge();
    const lost = (by?: string): GameEvent[] =>
      ["a", "b"].map((playerId) => ({ type: "skipTurnGained", playerId, tile: 30, ...(by && { by }) }));
    const count = (events: GameEvent[]) => updateSteps(events, start, DEFAULT_TIMINGS).length;
    expect(count(lost())).toBe(5);
    expect(count(lost("auric").slice(0, 1))).toBe(3);
    expect(count(lost("auric"))).toBe(3);
  });
});
