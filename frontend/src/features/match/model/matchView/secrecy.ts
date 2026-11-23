import { isUnseen } from "@/game/domain/characters/warden/shadow";
import { placesHidden } from "@/game/domain/core/projection";
import type { PlayerId } from "@/game/domain/types";
import type { MatchView } from "./view";

/** Events about an unseen Warden the table may still read: that he went, or a clone took his place. */
const ANNOUNCED = new Set(["wardenFaded", "wardenRevealed", "cloneShattered", "faceStolen", "stolenUsed"]);

/** Whose secrets this screen shows: its seat, or the lone human against bots; null for spectators. */
export function secretSeer(
  viewerId: PlayerId | null,
  players: readonly { id: PlayerId }[],
  computerSeats: readonly PlayerId[],
  spectator: boolean,
): PlayerId | null {
  if (spectator) return null;
  if (viewerId !== null) return viewerId;
  const humans = players.filter((player) => !computerSeats.includes(player.id));
  return humans.length === 1 ? (humans[0]?.id ?? null) : null;
}

/** The view as `seer` sees it: an unseen Warden stands on his clone or nowhere, and his traps are hidden. */
export function maskView(view: MatchView, seer: PlayerId | null): MatchView {
  const hidden = view.players.filter((player) => player.id !== seer && isUnseen(player));
  const ownTraps = view.specters.filter((specter) => specter.owner === seer);
  if (hidden.length === 0 && ownTraps.length === view.specters.length) return view;
  const ids = new Set(hidden.map((player) => player.id));
  const vanishedIds = vanished(view, seer);
  return {
    ...view,
    // To everyone else the clone is the Warden: he walks where it walks.
    players: view.players.map((player) =>
      ids.has(player.id) && player.warden.clone !== null
        ? { ...player, position: player.warden.clone, warden: { ...player.warden, clone: null, shadow: 0 } }
        : player,
    ),
    specters: ownTraps,
    // No one is followed while an unseen Warden plays: the camera, dice and reachable tiles would give him away.
    activePlayerId: vanishedIds.has(view.activePlayerId) ? "" : view.activePlayerId,
    movingPlayerId: view.movingPlayerId !== null && ids.has(view.movingPlayerId) ? null : view.movingPlayerId,
    walkEnd: view.walkEnd && ids.has(view.walkEnd.playerId) ? null : view.walkEnd,
    effect:
      view.effect && ids.has(view.effect.playerId) && !ANNOUNCED_EFFECTS.has(view.effect.kind) ? null : view.effect,
    log: view.log.filter(
      ({ event }) =>
        ANNOUNCED.has(event.type) || (!placesHidden(event, ids) && !("playerId" in event && ids.has(event.playerId))),
    ),
  };
}

const ANNOUNCED_EFFECTS = new Set(["wardenFaded", "cloneRaised", "cloneShattered", "faceStolen", "stolenUsed"]);

/** Players drawn nowhere on `seer`'s board: unseen Wardens without a clone in their place. */
export function vanished(view: MatchView, seer: PlayerId | null): Set<PlayerId> {
  return new Set(
    view.players
      .filter((player) => player.id !== seer && isUnseen(player) && player.warden.clone === null)
      .map((player) => player.id),
  );
}
