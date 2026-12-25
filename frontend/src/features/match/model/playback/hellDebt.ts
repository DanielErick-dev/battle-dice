/** Hell's Debt: a soul marked, then paying one wound per turn. */
import { withPlayer } from "../matchView";
import { playerTileEffect } from "./helpers";
import type { StepHandlers } from "./types";

export const hellDebtSteps: StepHandlers<"soulMarked" | "soulPaid"> = {
  soulMarked: (event, timings) => [
    {
      apply: (view) => ({
        ...withPlayer(view, event.playerId, ({ soulMark }) => ({
          soulMark: { by: event.by, wounds: [...(soulMark?.wounds ?? []), ...event.wounds] },
        })),
        effect: { ...playerTileEffect(view, event.playerId, "soulMarked"), count: event.wounds.length },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  soulPaid: (event, timings) => [
    {
      apply: (view) => ({
        // Their turn is over, yet the camera stays to see them pay.
        ...withPlayer(view, event.playerId, (player) => ({
          soulMark:
            player.soulMark && event.left > 0 ? { ...player.soulMark, wounds: player.soulMark.wounds.slice(1) } : null,
          energy: player.energy - event.energyLost,
          skipTurns: player.skipTurns + (event.wound === "turn" ? 1 : 0),
        })),
        movingPlayerId: event.playerId,
        effect: {
          ...playerTileEffect(view, event.playerId, "soulPaid"),
          debt: { wound: event.wound, energyLost: event.energyLost, spared: event.spared, left: event.left },
        },
      }),
      durationMs: timings.noticeMs,
    },
  ],
};
