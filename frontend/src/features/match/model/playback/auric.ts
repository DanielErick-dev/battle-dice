/** Auric: flooded tiles, whirlpools, the tide he rides and the Sea Dragon. */
import { nextFxId, withFx } from "../matchView/fx";
import { withPlayer, type MatchView } from "../matchView";
import type { TileId } from "@/game/domain/types";
import { carried, playerTileEffect, tileOf } from "./helpers";
import type { StepHandlers } from "./types";

/** The spells the water took off `tiles` are gone. */
function washed(view: MatchView, tiles: readonly TileId[]): MatchView {
  const gone = new Set(tiles);
  const dry = <T extends { tile: TileId }>(list: readonly T[]) => list.filter((spell) => !gone.has(spell.tile));
  return {
    ...view,
    blackFlames: dry(view.blackFlames),
    scarletFlames: dry(view.scarletFlames),
    enchantedTiles: dry(view.enchantedTiles),
    specters: dry(view.specters),
    seals: dry(view.seals),
    voidScars: dry(view.voidScars),
    pinnedTraps: view.pinnedTraps.filter((tile) => !gone.has(tile)),
  };
}

export const auricSteps: StepHandlers<
  | "tilesFlooded"
  | "whirlpoolPulled"
  | "tideSurfed"
  | "playerSoaked"
  | "tideToll"
  | "currentReversed"
  | "tunnelDived"
  | "leviathanLeapt"
  | "delugeCleansed"
> = {
  tilesFlooded: (event, timings) => {
    return [
      {
        // The water rolls over the tiles, then they stay flooded and what it washed is gone.
        apply: (view) =>
          withFx(view, {
            tide: { id: nextFxId(view.fx.tide), playerId: event.playerId, path: event.tiles, rolling: true },
          }),
        durationMs: timings.tideMs,
      },
      {
        apply: (view) => ({
          ...withFx(
            washed(
              withPlayer(view, event.playerId, (player) => ({ energy: player.energy + event.energy })),
              event.cleansed,
            ),
            { tide: view.fx.tide && { ...view.fx.tide, rolling: false } },
          ),
          floodedTiles: [...new Set([...view.floodedTiles, ...event.tiles])],
          effect: { ...playerTileEffect(view, event.playerId, "flooded"), count: event.tiles.length },
        }),
        durationMs: timings.noticeMs,
      },
    ];
  },
  whirlpoolPulled: (event, timings) => [
    {
      apply: (view) =>
        withFx(view, {
          whirlpool: {
            id: nextFxId(view.fx.whirlpool),
            playerId: event.playerId,
            tile: event.tile,
            pulled: event.pulled,
          },
        }),
      durationMs: timings.noticeMs,
    },
    {
      apply: (view) => ({
        ...event.pulled.reduce(
          (next: MatchView, victim) => withPlayer(next, victim, () => ({ position: event.tile })),
          view,
        ),
        effect: {
          ...tileOf({ playerId: event.playerId, tile: event.tile }),
          kind: "whirlpool",
          count: event.pulled.length,
        },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  tideSurfed: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        effect: { ...playerTileEffect(view, event.playerId, "surfed"), count: event.path.length },
      }),
      durationMs: timings.effectWarmupMs,
    },
    ...carried(event.playerId, event.path, timings),
  ],
  playerSoaked: (event, timings) => [
    {
      apply: (view) => ({
        ...withPlayer(view, event.playerId, () => ({ soakedBy: event.owner })),
        effect: { ...tileOf(event), kind: "soaked" },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  tideToll: (event, timings) => [
    {
      apply: (view) => {
        const paid = withPlayer(view, event.from, (player) => ({
          soakedBy: null,
          energy: player.energy - event.energy,
        }));
        const fed = withPlayer(paid, event.playerId, (player) => ({
          energy: player.energy + event.energy,
          abilityCharge: player.abilityCharge + event.charge,
        }));
        return { ...fed, effect: { ...playerTileEffect(view, event.from, "tideToll"), count: event.energy } };
      },
      durationMs: timings.noticeMs,
    },
  ],
  currentReversed: (event, timings) => [
    {
      apply: (view) => ({
        ...withPlayer(view, event.playerId, (player) => ({ auric: { ...player.auric, reverseRounds: event.rounds } })),
        effect: { ...playerTileEffect(view, event.playerId, "currentReversed"), count: event.rounds },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  tunnelDived: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        effect: { kind: "tunnel", playerId: event.playerId, from: event.from, to: event.to },
      }),
      durationMs: timings.effectWarmupMs,
    },
    {
      apply: (view) => ({
        ...withPlayer(view, event.playerId, () => ({ position: event.to })),
        movingPlayerId: event.playerId,
      }),
      durationMs: timings.noticeMs,
    },
  ],
  leviathanLeapt: (event, timings) => [
    {
      apply: (view) => ({
        ...withFx(view, {
          leviathan: { id: nextFxId(view.fx.leviathan), playerId: event.playerId, tiles: event.tiles },
        }),
        effect: { ...playerTileEffect(view, event.playerId, "leviathan"), count: event.victims.length },
      }),
      durationMs: timings.leviathanMs,
    },
  ],
  delugeCleansed: (event, timings) => {
    return [
      {
        apply: (view) => ({
          ...washed(view, event.tiles),
          effect: { ...playerTileEffect(view, event.playerId, "deluge"), count: event.tiles.length },
        }),
        durationMs: timings.noticeMs,
      },
    ];
  },
};
