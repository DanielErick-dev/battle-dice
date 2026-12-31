/** Kage Rubra: black fire and the Susanoo. */
import { FLAME_HITS, FLAME_TURNS } from "@/game/domain/characters/kage/flames";
import type { PlayerId, TileId } from "@/game/domain/types";
import { nextFxId, withFx, withPlayer, withPlayerAt, type MatchView } from "../matchView";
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
    actOut(event.playerId, "ignite", "amaterasuBreeze", timings.kindleMs),
    {
      apply: (view) => ({
        ...withFx(view, { breeze: { id: nextFxId(view.fx.breeze) }, ...actedOut(view) }),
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

/** She acts a card's jutsu out, under its banner. */
function actOut(
  playerId: PlayerId,
  clip: "ignite" | "summon",
  kind: "eternalEclipse" | "susanooSword" | "amaterasuBreeze",
  durationMs: number,
): PlaybackStep {
  return {
    apply: (view) => {
      const tile = view.players.find(({ id }) => id === playerId)?.position ?? 0;
      return {
        ...withFx(view, { conjuring: { id: nextFxId(view.fx.conjuring), playerId, clip, card: true } }),
        effect: { kind, playerId, from: tile, to: tile },
      };
    },
    durationMs,
  };
}

/** Told once: left on, it would speak over whatever else she does. The id stays, for the next jutsu's to differ. */
const actedOut = (view: MatchView) => ({ conjuring: view.fx.conjuring && { ...view.fx.conjuring, clip: null } });

/** Susanoo's Sword, before the walk it clears: her gesture, the cuts, and the crescent flying off. */
function swordSteps(playerId: PlayerId, timings: PlaybackTimings): PlaybackStep[] {
  return [
    actOut(playerId, "ignite", "susanooSword", timings.kindleMs * 0.8),
    {
      apply: (view) => withFx(view, { slash: { id: nextFxId(view.fx.slash), playerId } }),
      durationMs: timings.noticeMs,
    },
    { apply: (view) => withFx(view, { slash: null, ...actedOut(view) }), durationMs: 0 },
  ];
}

/** Whoever the Eternal Eclipse hypnotised walks into the black fire by themselves, her marks turning over them. */
export function tranceSteps(
  playerId: PlayerId,
  from: TileId,
  path: readonly TileId[],
  timings: PlaybackTimings,
): PlaybackStep[] {
  return [
    {
      apply: (view) => ({
        ...withFx(view, { entranced: { playerId } }),
        movingPlayerId: playerId,
        effect: { kind: "entranced", playerId, from, to: path.at(-1) ?? from },
      }),
      durationMs: timings.noticeMs * 0.75,
    },
    ...path.map((tile, index) => ({
      apply: (view: MatchView) => withPlayerAt(view, playerId, tile),
      durationMs: index === path.length - 1 ? timings.arriveMs : timings.stepMs,
    })),
    { apply: (view) => withFx(view, { entranced: null }), durationMs: 0 },
  ];
}

/** Told between a card and what it does: the Alchemist's and the Scribe's passives, fed by anyone's card. */
const PASSIVES: ReadonlySet<GameEvent["type"]> = new Set(["condenserFed", "inkGained"]);

/** The event that brought on the one at `index`, looking past the passives told in between. */
export function causeOf(events: readonly GameEvent[], index: number): GameEvent | undefined {
  return events.slice(0, index).findLast(({ type }) => !PASSIVES.has(type));
}

/**
 * Her Ocular Awakening after the signs, her Eternal Eclipse or the Susanoo's Sword: she acts the jutsu out, and it takes
 * hold part way into the gesture. Black fire or an armour out of any other card goes on as it is.
 */
export function withJutsu(
  event: GameEvent,
  cause: GameEvent | undefined,
  steps: PlaybackStep[],
  timings: PlaybackTimings,
): PlaybackStep[] {
  if (event.type === "playerMoved" && cause?.type === "cardPlayed" && cause.card.cardId === "susanooSword")
    return [...swordSteps(event.playerId, timings), ...steps];
  if (event.type !== "flamesLit" && event.type !== "armourRaised") return steps;
  const { playerId } = event;
  const summons = event.type === "armourRaised";
  const eclipse = summons && cause?.type === "cardPlayed" && cause.card.cardId === "eternalEclipse";
  const awakened = cause?.type === "abilityUsed" && cause.ability === "ocularAwakening";
  if (!(eclipse || awakened) || cause.playerId !== playerId) return steps;
  const calling = actOut(playerId, "summon", "eternalEclipse", timings.summonMs);
  const gesture: PlaybackStep = eclipse
    ? {
        ...calling,
        apply: (view) => withFx(calling.apply(view), { eclipse: { id: nextFxId(view.fx.eclipse), playerId } }),
      }
    : {
        apply: (view) =>
          withFx(view, {
            conjuring: { id: nextFxId(view.fx.conjuring), playerId, clip: summons ? "summon" : "ignite" },
          }),
        durationMs: summons ? timings.summonMs : timings.kindleMs,
      };
  const told: PlaybackStep = { apply: (view) => withFx(view, actedOut(view)), durationMs: 0 };
  const [taking, ...rest] = steps;
  if (!taking) return steps;
  return [
    gesture,
    summons ? { ...taking, durationMs: timings.susanooMs * (eclipse ? 1.3 : 1) } : taking,
    ...rest,
    told,
  ];
}
