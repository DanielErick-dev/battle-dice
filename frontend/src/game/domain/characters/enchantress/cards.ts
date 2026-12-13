import { gainEnergy, loseEnergy, MAX_ENERGY } from "../../core/energy";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { sameSpace } from "../../board/reach";
import { isUntouchable } from "../../core/playerStatus";
import type { GameErrorCode } from "../../core/errors";
import type { Board } from "../../board/types";
import type { CardId } from "../../cards/catalog";
import type { CardInstance, Player, PlayerId } from "../../core/state";
import { charm, charmedBy, progressOf } from "./charm";

/** Rounds the Enchanted Kiss charms for. */
export const KISS_ROUNDS = 4;
/** Most energy the Borrowed Heart takes. */
export const BORROWED_ENERGY = 5;

/** Her charmed in her own space and not untouchable, leader first: who the Forced Waltz can swap. */
export function waltzPartners(board: Board, players: readonly Player[], playerId: PlayerId): Player[] {
  const her = players.find((player) => player.id === playerId);
  if (!her) return [];
  return charmedBy(players, playerId)
    .filter((player) => !isUntouchable(player) && sameSpace(board, player.position, her.position))
    .sort((a, b) => progressOf(board, b) - progressOf(board, a));
}

/** The charmed one with the most energy, for the Borrowed Heart. */
export function heartDonor(players: readonly Player[], playerId: PlayerId): Player | null {
  return (
    charmedBy(players, playerId)
      .filter((player) => player.energy > 0)
      .sort((a, b) => b.energy - a.energy)[0] ?? null
  );
}

export function enchantressBlocker(
  board: Board,
  players: readonly Player[],
  player: Player,
  cardId: CardId,
): GameErrorCode | null {
  switch (cardId) {
    case "forcedWaltz":
      return waltzPartners(board, players, player.id).length >= 2 ? null : "NOT_ENOUGH_CHARMED";
    case "borrowedHeart":
      if (player.energy >= MAX_ENERGY) return "ENERGY_FULL";
      return heartDonor(players, player.id) ? null : "NO_CHARMED_ENERGY";
    case "loveShield":
      return player.enchantress.loveShield ? "LOVE_SHIELD_UP" : null;
    default:
      return null;
  }
}

export function enchantedKiss(draft: Draft, playerId: PlayerId, targetId: PlayerId): void {
  charm(draft, playerId, targetId, KISS_ROUNDS, "kiss");
}

/** The Forced Waltz: the charmed leader and the last of her charmed trade places; neither tile acts. */
export function forcedWaltz(draft: Draft, playerId: PlayerId): void {
  const partners = waltzPartners(draft.state.board, draft.players, playerId);
  const first = partners[0];
  const second = partners.at(-1);
  if (!first || !second || first.id === second.id) return;
  draft.events.push(
    { type: "waltzForced", playerId, first: first.id, second: second.id },
    { type: "cardTeleported", playerId: first.id, from: first.position, to: second.position },
    { type: "cardTeleported", playerId: second.id, from: second.position, to: first.position },
  );
  updatePlayer(draft, first.id, () => ({ position: second.position, realmEntry: second.realmEntry }));
  updatePlayer(draft, second.id, () => ({ position: first.position, realmEntry: first.realmEntry }));
}

/** The Borrowed Heart: up to BORROWED_ENERGY from the richest charmed one, into her (to pay another card). */
export function borrowHeart(draft: Draft, playerId: PlayerId): void {
  const donor = heartDonor(draft.players, playerId);
  if (!donor) return;
  const room = MAX_ENERGY - playerIn(draft, playerId).energy;
  const energy = gainEnergy(draft, playerId, loseEnergy(draft, donor.id, Math.min(BORROWED_ENERGY, room)));
  draft.events.push({ type: "heartBorrowed", playerId, from: donor.id, energy });
}

/** The Love Shield goes face down off the pile, until an attack on her turns it over (see answerLove). */
export function setLoveShield(draft: Draft, playerId: PlayerId, card: CardInstance): void {
  updatePlayer(draft, playerId, (player) => ({
    enchantress: { ...player.enchantress, loveShield: card },
    discard: player.discard.filter((candidate) => candidate.uid !== card.uid),
    graveyard: player.graveyard.filter((uid) => uid !== card.uid),
  }));
  draft.events.push({ type: "loveShieldSet", playerId });
}
