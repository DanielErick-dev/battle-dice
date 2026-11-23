/** Seraphiel's Celestial Echo and both decks' cards. */
import { withPlayer } from "../matchView";
import { playerTileEffect } from "./helpers";
import type { StepHandlers } from "./types";

export const seraphCardsSteps: StepHandlers<
  | "echoReady"
  | "echoed"
  | "pillarRaised"
  | "judgmentBlessed"
  | "heavenDesecrated"
  | "ashAura"
  | "apocalypseFallen"
  | "hellGateOpened"
> = {
  echoReady: (event, timings) => [
    {
      apply: (view) => ({
        ...withPlayer(view, event.playerId, (player) => ({ seraph: { ...player.seraph, echo: true } })),
        effect: playerTileEffect(view, event.playerId, "echoReady"),
      }),
      durationMs: timings.noticeMs,
    },
  ],
  echoed: (event, timings) => [
    {
      apply: (view) => ({
        ...withPlayer(view, event.playerId, (player) => ({ seraph: { ...player.seraph, echo: false } })),
        effect: playerTileEffect(view, event.playerId, "echoed"),
      }),
      durationMs: timings.noticeMs,
    },
  ],
  pillarRaised: (event, timings) => [
    {
      apply: (view) => ({
        ...withPlayer(view, event.playerId, (player) => ({ seraph: { ...player.seraph, pillar: true } })),
        effect: playerTileEffect(view, event.playerId, "pillarRaised"),
      }),
      durationMs: timings.noticeMs,
    },
  ],
  judgmentBlessed: (event, timings) => [
    {
      apply: (view) => ({ ...view, effect: playerTileEffect(view, event.playerId, "seraphJudgment") }),
      durationMs: timings.noticeMs,
    },
  ],
  heavenDesecrated: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        effect: { ...playerTileEffect(view, event.targetId, "desecrated"), count: event.count },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  ashAura: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        effect: { ...playerTileEffect(view, event.playerId, "ashAura"), count: event.victims.length },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  apocalypseFallen: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        effect: { ...playerTileEffect(view, event.playerId, "apocalypseFall"), count: event.victims.length },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  hellGateOpened: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        hellGates: [...view.hellGates, { tile: event.tile, owner: event.playerId }],
        effect: { kind: "hellGate", playerId: event.playerId, from: event.tile, to: event.tile },
      }),
      durationMs: timings.noticeMs,
    },
  ],
};
