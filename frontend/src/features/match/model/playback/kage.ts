/** Kage Rubra: black fire and the Susanoo. */
import { FLAME_HITS, FLAME_TURNS } from "@/game/domain/characters/kage/flames";
import { nextFxId, withFx, withPlayer, withPlayerAt } from "../matchView";
import type { GameEvent } from "@/game/domain/core/events";
import type { PlaybackTimings } from "@/features/shared/config";
import type { PlaybackStep, StepHandlers } from "./types";

export const kageSteps: StepHandlers<
  "susanooRepelled" | "flamesLit" | "flamesScorched" | "flamesRenewed" | "flamesFaded"
> = {
  susanooRepelled: (event, timings) => {
    // They reach her tile and the Susanoo throws them back; they get up there.
    return [
      {
        apply: (view) => ({
          ...withFx(withPlayerAt(view, event.playerId, event.to), {
            trample: {
              id: nextFxId(view.fx.trample),
              by: event.by,
              victim: event.playerId,
              tile: event.tile,
              phase: "flying",
              susanoo: true,
            },
          }),
          effect: { kind: "repelled", playerId: event.playerId, from: event.tile, to: event.to },
        }),
        durationMs: timings.trampleFlightMs,
      },
      {
        apply: (view) => withFx(view, { trample: view.fx.trample && { ...view.fx.trample, phase: "over" } }),
        durationMs: timings.trampleRecoverMs,
      },
    ];
  },
  flamesLit: (event, timings) => {
    return [
      {
        apply: (view) => ({
          ...view,
          blackFlames: [
            ...view.blackFlames,
            ...event.tiles.map((tile) => ({
              tile,
              owner: event.playerId,
              turnsLeft: FLAME_TURNS,
              burnsLeft: FLAME_HITS,
            })),
          ],
          // The fairy's snow under the fire melts.
          enchantedTiles: view.enchantedTiles.filter((enchanted) => !event.tiles.includes(enchanted.tile)),
        }),
        durationMs: timings.noticeMs,
      },
    ];
  },
  flamesScorched: (event, timings) => {
    return [
      {
        apply: (view) => ({
          ...withPlayer(
            withPlayer(view, event.playerId, (player) => ({ energy: player.energy - event.energyLost })),
            event.owner,
            (player) => ({ abilityCharge: player.abilityCharge + (event.charged ? 1 : 0) }),
          ),
          effect: {
            kind: "flames",
            playerId: event.playerId,
            from: event.tile,
            to: event.tile,
            flames: { energyLost: event.energyLost, owner: event.owner },
          },
        }),
        durationMs: timings.noticeMs,
      },
    ];
  },
  flamesRenewed: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        blackFlames: view.blackFlames.map((flame) =>
          event.tiles.includes(flame.tile)
            ? { ...flame, turnsLeft: flame.turnsLeft + event.turns, burnsLeft: flame.burnsLeft + event.burns }
            : flame,
        ),
      }),
      durationMs: timings.noticeMs,
    },
  ],
  flamesFaded: (event) => {
    return [
      {
        apply: (view) => ({
          ...view,
          blackFlames: view.blackFlames.filter(
            (flame) => flame.owner !== event.owner || !event.tiles.includes(flame.tile),
          ),
        }),
        durationMs: 0,
      },
    ];
  },
};

/**
 * Her Ocular Awakening after the signs: she acts out the jutsu she chose, and it takes hold part way into the gesture.
 * Black fire or an armour out of a card (`previous` is not her ability) goes on as it is.
 */
export function withJutsu(
  event: GameEvent,
  previous: GameEvent | undefined,
  steps: PlaybackStep[],
  timings: PlaybackTimings,
): PlaybackStep[] {
  if (event.type !== "flamesLit" && event.type !== "armourRaised") return steps;
  const { playerId } = event;
  if (previous?.type !== "abilityUsed" || previous.ability !== "ocularAwakening" || previous.playerId !== playerId)
    return steps;
  const summons = event.type === "armourRaised";
  const gesture: PlaybackStep = {
    apply: (view) =>
      withFx(view, {
        conjuring: { id: nextFxId(view.fx.conjuring), playerId, clip: summons ? "summon" : "ignite" },
      }),
    durationMs: summons ? timings.summonMs : timings.kindleMs,
  };
  // Told once: left on, it would speak over whatever else she does. The id stays, for the next jutsu's to differ.
  const told: PlaybackStep = {
    apply: (view) => withFx(view, { conjuring: view.fx.conjuring && { ...view.fx.conjuring, clip: null } }),
    durationMs: 0,
  };
  const [taking, ...rest] = steps;
  if (!taking) return steps;
  return [gesture, summons ? { ...taking, durationMs: timings.susanooMs } : taking, ...rest, told];
}
