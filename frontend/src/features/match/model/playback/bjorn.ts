/** Bjorn: Untamed and his trample. */
import { nextFxId, withFx, withPlayer, withPlayerAt, type MatchView } from "../matchView";
import { playerTileEffect } from "./helpers";
import type { StepHandlers } from "./types";

export const bjornSteps: StepHandlers<
  | "untamedUnleashed"
  | "playerTrampled"
  | "doubleImpactReady"
  | "crystalsRaised"
  | "crystalShattered"
  | "crystalsMelted"
  | "moveDebtGained"
  | "moveDebtPaid"
> = {
  doubleImpactReady: (event, timings) => [
    {
      apply: (view) => ({
        ...withPlayer(view, event.playerId, () => ({ bjorn: { doubleImpact: 2 } })),
        effect: playerTileEffect(view, event.playerId, "doubleImpact"),
      }),
      durationMs: timings.noticeMs,
    },
  ],
  crystalsRaised: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        crystals: [
          ...view.crystals.filter((crystal) => !event.tiles.includes(crystal.tile)),
          ...event.tiles.map((tile) => ({ tile, owner: event.playerId, roundsLeft: 3 })),
        ],
        effect: { ...playerTileEffect(view, event.playerId, "crystalsRaised"), count: event.tiles.length },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  crystalShattered: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        crystals: view.crystals.filter((crystal) => crystal.tile !== event.tile),
        effect: {
          kind: "crystalShattered",
          playerId: event.playerId,
          from: event.tile,
          to: event.path.at(-1) ?? event.tile,
          count: event.path.length,
        },
      }),
      durationMs: timings.noticeMs,
    },
    ...event.path.map((tile) => ({
      apply: (view: MatchView) => withPlayerAt(view, event.playerId, tile),
      durationMs: timings.pushStepMs,
    })),
  ],
  crystalsMelted: (event) => [
    {
      apply: (view) => ({ ...view, crystals: view.crystals.filter((crystal) => !event.tiles.includes(crystal.tile)) }),
      durationMs: 0,
    },
  ],
  moveDebtGained: (event, timings) => [
    {
      apply: (view) => ({
        ...withPlayer(view, event.playerId, (player) => ({ moveDebt: player.moveDebt + event.debt })),
        effect: { ...playerTileEffect(view, event.playerId, "moveDebt"), count: event.debt },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  moveDebtPaid: (event, timings) => [
    {
      apply: (view) => ({
        ...withPlayer(view, event.playerId, () => ({ moveDebt: event.left })),
        effect: { ...playerTileEffect(view, event.playerId, "debtPaid"), count: event.absorbed },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  untamedUnleashed: (event) => {
    return [
      {
        apply: (view) =>
          withPlayer(view, event.playerId, () => ({
            untamed: event.turns,
            reversedRolls: 0,
          })),
        durationMs: 0,
      },
    ];
  },
  playerTrampled: (event, timings) => {
    const trample = {
      by: event.by,
      victim: event.playerId,
      tile: event.tile,
    };
    // Caught sitting out a lost turn, they get up off their chair first.
    const getUp = {
      apply: (view: MatchView) =>
        withFx(view, { trample: { id: nextFxId(view.fx.trample), ...trample, phase: "rise" } }),
      durationMs: timings.trampleRiseMs,
    };
    return [
      ...(event.seated ? [getUp] : []),
      {
        apply: (view) => {
          const current = view.fx.trample;
          // The same trample goes on after the rise.
          const id = current?.phase === "rise" ? current.id : nextFxId(current);
          return withFx(view, { trample: { id, ...trample, phase: "shove" } });
        },
        durationMs: timings.trampleShoveMs,
      },
      {
        apply: (view) => ({
          ...withFx(withPlayerAt(view, event.playerId, event.path.at(-1) ?? event.tile), {
            trample: view.fx.trample && { ...view.fx.trample, phase: "flying" },
          }),
          effect: {
            ...playerTileEffect(view, event.playerId, "trampled"),
            count: event.path.length,
          },
        }),
        durationMs: timings.trampleFlightMs,
      },
      {
        apply: (view) => withFx(view, { trample: view.fx.trample && { ...view.fx.trample, phase: "over" } }),
        durationMs: timings.trampleRecoverMs,
      },
    ];
  },
};
