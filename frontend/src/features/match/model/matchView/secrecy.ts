import { isUnseen } from "@/game/domain/characters/warden/shadow";
import { placesHidden, veilName, veilWebs } from "@/game/domain/core/projection";
import { CARD_CATALOG, type CardId } from "@/game/domain/cards/catalog";
import { hiddenCard } from "@/game/domain/core/hidden";
import type { PlayerId } from "@/game/domain/types";
import { sharesSecrets } from "@/game/domain/core/teams";
import type { MatchView } from "./view";

/** Events about an unseen Warden the table may still read: that he went, a clone took his place, or he gave up. */
const ANNOUNCED = new Set([
  "wardenFaded",
  "wardenRevealed",
  "cloneShattered",
  "faceStolen",
  "stolenUsed",
  "playerGaveUp",
]);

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

/** The view as `seer` sees it: secret cards face down, an unseen Warden on his clone or nowhere, his traps hidden. */
export function maskView(view: MatchView, seer: PlayerId | null): MatchView {
  return maskDraws(maskReady(maskSecretCards(maskWarden(view, seer), seer), seer), seer);
}

/** An ability coming ready is news to its own side only. */
function maskReady(view: MatchView, seer: PlayerId | null): MatchView {
  const theirs = (playerId: PlayerId) => !sharesSecrets(view.players, seer, playerId);
  const effect = view.effect?.kind === "abilityReady" && theirs(view.effect.playerId) ? null : view.effect;
  const log = view.log.filter(({ event }) => event.type !== "abilityReady" || !theirs(event.playerId));
  if (effect === view.effect && log.length === view.log.length) return view;
  return { ...view, effect, log };
}

/** What someone else draws comes up face down, but for a card that left the seer's own hand. Nobody's eyes (a bot's turn among friends) see none. */
function maskDraws(view: MatchView, seer: PlayerId | null): MatchView {
  const { drawing } = view.fx;
  if (!drawing || drawing.playerId === seer) return view;
  const from = drawing.takenFrom ?? drawing.givenBy;
  if (from && seer !== null && from === view.players.find(({ id }) => id === seer)?.name) return view;
  return { ...view, fx: { ...view.fx, drawing: { ...drawing, card: hiddenCard(0) } } };
}

/** A secret card (the Love Shield, the Bluff) cast by someone else shows face down and stays out of the log. */
function maskSecretCards(view: MatchView, seer: PlayerId | null): MatchView {
  const secret = (event: { playerId: PlayerId; card: { cardId: string } }) =>
    !sharesSecrets(view.players, seer, event.playerId) && CARD_CATALOG[event.card.cardId as CardId]?.secret === true;
  const { cast } = view.fx;
  const castHidden = cast !== null && secret(cast);
  const logged = view.log.filter(({ event }) => !(event.type === "cardPlayed" && secret(event)));
  const named = logged.map((entry) => {
    const { event } = entry;
    if (event.type !== "loveRefused" && event.type !== "bluffCalled" && event.type !== "cardBlocked") return entry;
    const veiled = sharesSecrets(view.players, seer, event.playerId) ? event : veilName(event);
    return veiled === event ? entry : { ...entry, event: veiled };
  });
  const effect = veilEffect(view, seer);
  const sameLog = logged.length === view.log.length && named.every((entry, index) => entry === logged[index]);
  if (!castHidden && sameLog && effect === view.effect) return view;
  return {
    ...view,
    fx: castHidden ? { ...view.fx, cast: { ...cast, card: hiddenCard(0), targetId: null } } : view.fx,
    log: sameLog ? view.log : named,
    effect,
  };
}

/** The banner of an attack lost or judged names no secret card either, but to whoever threw it. */
function veilEffect({ effect, players }: MatchView, seer: PlayerId | null): MatchView["effect"] {
  if (!effect) return effect;
  const seerName = players.find(({ id }) => id === seer)?.name;
  if (effect.love?.cardId && (seerName === undefined || effect.love.otherName !== seerName)) {
    const love = veilName(effect.love);
    return love === effect.love ? effect : { ...effect, love };
  }
  if (effect.verdict?.cardId && !sharesSecrets(players, seer, effect.playerId)) {
    const verdict = veilName(effect.verdict);
    return verdict === effect.verdict ? effect : { ...effect, verdict };
  }
  return effect;
}

function maskWarden(view: MatchView, seer: PlayerId | null): MatchView {
  const hidden = view.players.filter((player) => isUnseen(player) && !sharesSecrets(view.players, seer, player.id));
  const ownTraps = view.specters.filter((specter) => sharesSecrets(view.players, seer, specter.owner));
  if (hidden.length === 0 && ownTraps.length === view.specters.length) return view;
  const ids = new Set(hidden.map((player) => player.id));
  const vanishedIds = vanished(view, seer);
  return {
    ...view,
    // To his rivals the clone is the Warden: he walks where it walks.
    players: view.players.map((player) =>
      ids.has(player.id) && player.warden.clone !== null
        ? { ...player, position: player.warden.clone, warden: { ...player.warden, clone: null, shadow: 0 } }
        : player,
    ),
    specters: ownTraps,
    beasts: veilWebs(view.beasts, ids),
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

const ANNOUNCED_EFFECTS = new Set([
  "wardenFaded",
  "cloneRaised",
  "cloneShattered",
  "faceStolen",
  "stolenUsed",
  "gaveUp",
]);

/** Players drawn nowhere on `seer`'s board: unseen Wardens without a clone in their place. */
export function vanished(view: MatchView, seer: PlayerId | null): Set<PlayerId> {
  return new Set(
    view.players
      .filter(
        (player) => isUnseen(player) && !sharesSecrets(view.players, seer, player.id) && player.warden.clone === null,
      )
      .map((player) => player.id),
  );
}
