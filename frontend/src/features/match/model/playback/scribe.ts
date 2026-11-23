/** Flesh Scribe: Blood and Ash Seals, ink, prophecies and the Poisoned Contract. */
import { HIDDEN } from "@/game/domain/core/hidden";
import { withPlayer } from "../matchView";
import type { SealView } from "../matchView/view";
import { playerTileEffect, tileOf } from "./helpers";
import type { StepHandlers } from "./types";

export const scribeSteps: StepHandlers<
  | "sealsWritten"
  | "sealBroken"
  | "inkGained"
  | "prophecyWritten"
  | "prophecyJudged"
  | "contractSigned"
  | "cardsPoisoned"
  | "scrollBroken"
  | "poisonBacklash"
  | "handSpasm"
> = {
  // Which is which arrives with the final sync, for the writer's eyes only.
  sealsWritten: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        seals: [...view.seals, ...event.tiles.map((tile): SealView => ({ tile, owner: event.playerId, kind: HIDDEN }))],
        effect: { ...playerTileEffect(view, event.playerId, "sealsWritten"), count: event.tiles.length },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  sealBroken: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        seals: view.seals.filter((seal) => seal.tile !== event.tile),
        effect: {
          ...tileOf(event),
          kind: "seal",
          seal: { kind: event.kind, owner: event.owner, energyLost: 0, energyGained: 0 },
        },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  inkGained: (event) => [
    {
      apply: (view) => withPlayer(view, event.playerId, () => ({ scribe: { ink: event.ink } })),
      durationMs: 0,
    },
  ],
  prophecyWritten: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        effect: { ...playerTileEffect(view, event.targetId, "prophecyWritten"), count: event.clauses },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  prophecyJudged: (event, timings) => [
    {
      apply: (view) => ({
        ...withPlayer(view, event.playerId, () => ({ prophecy: null })),
        effect: { ...playerTileEffect(view, event.playerId, "prophecyJudged"), count: event.hits },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  contractSigned: (event, timings) => [
    {
      apply: (view) => ({ ...view, effect: playerTileEffect(view, event.targetId, "contractSigned") }),
      durationMs: timings.noticeMs,
    },
  ],
  cardsPoisoned: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        effect: { ...playerTileEffect(view, event.playerId, "cardsPoisoned"), count: event.count },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  scrollBroken: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        effect: { ...playerTileEffect(view, event.playerId, "scrollBroken"), count: event.genuine ? 1 : 0 },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  poisonBacklash: (event, timings) => [
    {
      apply: (view) => ({ ...view, effect: playerTileEffect(view, event.playerId, "poisonBacklash") }),
      durationMs: timings.noticeMs,
    },
  ],
  handSpasm: (event, timings) => [
    {
      apply: (view) => ({ ...view, effect: playerTileEffect(view, event.targetId, "handSpasm") }),
      durationMs: timings.noticeMs,
    },
  ],
};
