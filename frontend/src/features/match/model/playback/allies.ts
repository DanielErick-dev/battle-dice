/** The cards played for a teammate. */
import { withPlayer } from "../matchView";
import { nameIn, playerTileEffect } from "./helpers";
import type { StepHandlers } from "./types";

export const alliesSteps: StepHandlers<"breathShared" | "battleCried"> = {
  breathShared: (event, timings) => [
    {
      apply: (view) => ({
        ...withPlayer(view, event.targetId, (ally) => ({
          energy: ally.energy + event.energy,
          skipTurns: ally.skipTurns - (event.freed ? 1 : 0),
        })),
        effect: {
          ...playerTileEffect(view, event.targetId, "breathShared"),
          count: event.energy,
          ally: { from: nameIn(view, event.playerId) ?? "", freed: event.freed },
        },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  // The bonuses themselves arrive with the sync after the card.
  battleCried: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        effect: { ...playerTileEffect(view, event.playerId, "battleCried"), count: event.bonus },
      }),
      durationMs: timings.noticeMs,
    },
  ],
};
