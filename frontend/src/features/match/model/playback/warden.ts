/** Shadow Warden: shadow traps, fading out of sight, stolen faces and his Hollow Clone. */
import { nextFxId, withFx } from "../matchView/fx";
import { withPlayer, type MatchView } from "../matchView";
import type { WardenState } from "@/game/domain/characters/warden/types";
import { MAX_ENERGY } from "@/game/domain/core/energy";
import type { PlayerId, TileId } from "@/game/domain/types";
import { playerTileEffect, tileOf } from "./helpers";
import type { StepHandlers } from "./types";

function withWarden(view: MatchView, playerId: PlayerId, patch: (warden: WardenState) => Partial<WardenState>) {
  return withPlayer(view, playerId, (player) => ({ warden: { ...player.warden, ...patch(player.warden) } }));
}

function smokeAt(view: MatchView, playerId: PlayerId, tile: TileId): MatchView {
  return withFx(view, { smoke: { id: nextFxId(view.fx.smoke), playerId, tile } });
}

function tileOfPlayer(view: MatchView, playerId: PlayerId): TileId {
  return view.players.find((player) => player.id === playerId)?.position ?? 0;
}

export const wardenSteps: StepHandlers<
  | "spectersSummoned"
  | "specterStruck"
  | "wardenFaded"
  | "pocketPicked"
  | "wardenRevealed"
  | "faceStolen"
  | "stolenUsed"
  | "mirrorArmed"
  | "eclipseFell"
  | "cloneWalked"
  | "cloneShattered"
> = {
  spectersSummoned: (event, timings) => [
    {
      // Only the owner's screen draws them (see BoardFx.seesHidden); others never get the tiles online.
      apply: (view) => ({
        ...view,
        specters: [...view.specters, ...event.tiles.map((tile) => ({ tile, owner: event.playerId, kind: event.kind }))],
        effect: { ...playerTileEffect(view, event.playerId, "specterPlanted"), count: event.tiles.length },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  specterStruck: (event, timings) => [
    {
      // The trap shows itself as it bites; its card follows as cardsStolen.
      apply: (view) => {
        const drained = withPlayer(view, event.playerId, (player) => ({ energy: player.energy - event.energyTaken }));
        const fed = withPlayer(drained, event.owner, (player) => ({
          energy: player.energy + event.energyTaken,
          abilityCharge: player.abilityCharge + event.chargeGained,
        }));
        return {
          ...fed,
          specters: view.specters.filter((specter) => specter.tile !== event.tile),
          effect: {
            ...tileOf(event),
            kind: "specter",
            specter: {
              kind: event.kind,
              owner: event.owner,
              energyTaken: event.energyTaken,
              energyGained: event.energyTaken,
              chargeGained: event.chargeGained,
            },
          },
        };
      },
      durationMs: timings.noticeMs,
    },
  ],
  wardenFaded: (event, timings) => [
    {
      apply: (view) => {
        const tile = tileOfPlayer(view, event.playerId);
        const faded = withWarden(view, event.playerId, (warden) => ({
          shadow: Math.max(warden.shadow, event.rounds),
          ...(event.clone !== undefined && { clone: event.clone }),
        }));
        return {
          ...smokeAt(faded, event.playerId, tile),
          effect: {
            ...playerTileEffect(view, event.playerId, event.clone !== undefined ? "cloneRaised" : "wardenFaded"),
            count: event.rounds,
          },
        };
      },
      durationMs: timings.noticeMs,
    },
  ],
  pocketPicked: (event, timings) => [
    {
      apply: (view) => {
        const robbed = withPlayer(view, event.playerId, (player) => ({ energy: player.energy - event.energy }));
        const paid = withPlayer(robbed, event.by, (player) => ({
          energy: Math.min(MAX_ENERGY, player.energy + event.energy),
        }));
        return { ...paid, effect: { ...playerTileEffect(view, event.playerId, "pocketPicked"), count: event.energy } };
      },
      durationMs: timings.noticeMs,
    },
  ],
  wardenRevealed: (event, timings) => [
    {
      apply: (view) => ({
        ...smokeAt(
          withWarden(view, event.playerId, () => ({ shadow: 0, clone: null })),
          event.playerId,
          event.tile,
        ),
        effect: { ...tileOf(event), kind: "wardenRevealed" },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  faceStolen: (event, timings) => [
    {
      apply: (view) => ({
        ...withWarden(view, event.playerId, (warden) => ({ stolen: [...warden.stolen, event.ability] })),
        effect: {
          ...playerTileEffect(view, event.targetId, "faceStolen"),
          ability: { id: event.ability },
        },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  stolenUsed: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        effect: {
          ...playerTileEffect(view, event.playerId, "stolenUsed"),
          ability: { id: event.ability },
          count: event.fused ? 2 : 1,
        },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  mirrorArmed: (event, timings) => [
    {
      apply: (view) => ({
        ...withWarden(view, event.playerId, () => ({ mirrored: true })),
        effect: playerTileEffect(view, event.playerId, "mirrorArmed"),
      }),
      durationMs: timings.noticeMs,
    },
  ],
  eclipseFell: (event, timings) => [
    {
      apply: (view) => {
        const drained = event.victims.reduce(
          (next, victim) => withPlayer(next, victim, () => ({ abilityCharge: 0 })),
          view,
        );
        return {
          ...drained,
          effect: { ...playerTileEffect(view, event.playerId, "eclipse"), count: event.victims.length },
        };
      },
      durationMs: timings.noticeMs,
    },
  ],
  cloneWalked: (event, timings) =>
    event.path.map((tile) => ({
      apply: (view: MatchView) => withWarden(view, event.playerId, () => ({ clone: tile })),
      durationMs: timings.stepMs,
    })),
  cloneShattered: (event, timings) => [
    {
      apply: (view) => ({
        ...smokeAt(
          withWarden(view, event.playerId, (warden) => ({
            clone: null,
            shadow: event.by === event.playerId ? warden.shadow : 0,
          })),
          event.playerId,
          event.tile,
        ),
        effect: { ...tileOf({ playerId: event.playerId, tile: event.tile }), kind: "cloneShattered" },
      }),
      durationMs: timings.noticeMs,
    },
  ],
};
