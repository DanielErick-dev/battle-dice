/** Small builders the playback handlers share. */
import type { AbilityId } from "@/game/domain/abilities/ability";
import type { PlayerId, TileId } from "@/game/domain/types";
import type { PlaybackTimings } from "@/features/shared/config";
import { withPlayerAt, type MatchView, type TileEffectView } from "../matchView";
import type { PlaybackStep } from "./types";

/** Acted out in full before anything comes of them. */
const LONG_CASTS: ReadonlySet<AbilityId> = new Set([
  "untamed",
  "beastCall",
  "raiseDead",
  "abyssalDominion",
  "cardGamble",
  "seraphielBlessing",
]);

/** Some abilities hold playback longer: the vial must burst before the Inversion, the archer aims before the volley. */
export function abilityUsedMs(ability: AbilityId, timings: PlaybackTimings): number {
  if (ability === "grandInversion") return timings.vialThrowMs;
  if (ability === "arrowRain") return timings.arrowAimMs;
  if (LONG_CASTS.has(ability)) return timings.longCastMs;
  if (ability === "timeWarp") return timings.gearCastMs;
  if (ability === "dormantFury") return timings.stormCastMs;
  if (ability === "ocularAwakening") return timings.signsMs;
  if (ability === "hellsDrag") return timings.dragCastMs;
  if (ability === "fairyBloom") return timings.frostAimMs;
  if (ability === "fireZone") return timings.fireThrowMs;
  return timings.noticeMs;
}

/** An ability notice over the player's tile. */
export function abilityEffect(
  view: MatchView,
  playerId: PlayerId,
  kind: "abilityReady" | "abilityUsed",
  id: AbilityId,
): TileEffectView {
  return { ...playerTileEffect(view, playerId, kind), ability: { id } };
}

/** Where a notice about a player on a tile shows. */
export function tileOf(event: { playerId: PlayerId; tile: TileId }) {
  return { playerId: event.playerId, from: event.tile, to: event.tile };
}

/** An effect shown over the tile the player stands on. */
export function playerTileEffect(view: MatchView, playerId: PlayerId, kind: TileEffectView["kind"]): TileEffectView {
  const tile = view.players.find((player) => player.id === playerId)?.position ?? 0;
  return { kind, playerId, from: tile, to: tile };
}

/** Walked along `path` without the tile at the end doing anything (pulled by a bond, carried by a stolen roll). */
export function carried(playerId: PlayerId, path: readonly TileId[], timings: PlaybackTimings): PlaybackStep[] {
  const end = path.at(-1);
  return path.map((tile, index) => ({
    apply: (view) => ({
      ...withPlayerAt(view, playerId, tile),
      walkEnd: end === undefined ? null : { playerId, tile: end, seconds: timings.arriveMs / 1000 },
      // Carried on someone else's turn (a stolen breeze, a bond's pull): the camera rides with them.
      movingPlayerId: playerId,
    }),
    durationMs: index === path.length - 1 ? timings.arriveMs : timings.stepMs,
  }));
}

/** A player's name in the view, if they're in it. */
export const nameIn = (view: MatchView, id: PlayerId) => view.players.find((player) => player.id === id)?.name;

/** Dragged tile by tile, the one furthest from done setting the pace: everyone moves on the same beat. */
export function dragSteps(
  dragged: readonly { playerId: PlayerId; path: readonly TileId[] }[],
  stepMs: number,
): PlaybackStep[] {
  const longest = Math.max(0, ...dragged.map(({ path }) => path.length));
  return Array.from({ length: longest }, (_, step) => ({
    apply: (view: MatchView) =>
      dragged.reduce((next, { playerId, path }) => {
        const tile = path[step];
        return tile === undefined ? next : withPlayerAt(next, playerId, tile);
      }, view),
    durationMs: stepMs,
  }));
}
