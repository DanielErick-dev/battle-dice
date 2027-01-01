import { isRival, rivalsOf } from "../../core/teams";
import { announceReady, chargeInDraft } from "../../abilities/charge";
import type { AbilityId } from "../../abilities/ability";
import type { CardId } from "../../cards/catalog";
import { gainEnergy } from "../../core/energy";
import { aimWard, isUntouchable } from "../../core/playerStatus";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { pathReached } from "../../board/board";
import { throwOnPile } from "../../cards/decks";
import { sameSpace } from "../../board/reach";
import { distanceBetween } from "../../board/march";
import type { Board } from "../../board/types";
import type { CardInstance, Player, PlayerId } from "../../core/state";
import type { Charm, CharmCause } from "./types";

/** Stopping this close to her, ahead or behind, charms. */
export const CHARM_RANGE = 2;
/** Rounds a charm adds when it comes from stopping near her or aiming at her. */
export const CHARM_ROUNDS = 2;
/** Energy she gets when a charmed one's attack on her is lost. */
export const LOVE_ENERGY = 2;
/** Charge each roll of a charmed one feeds her ability. */
export const CHARM_FEED = 1;

/** What was aimed at her; neither for the Scribe's prophecy, which is no card nor ability. */
type LoveAim = { cardId?: CardId; ability?: AbilityId };

export function isEnchantress(player: Player): boolean {
  return player.ability === "crimsonBall";
}

/** Opponents under `playerId`'s charm, in turn order. */
export function charmedBy(players: readonly Player[], playerId: PlayerId): Player[] {
  return rivalsOf(players, playerId).filter((player) => player.charm?.by === playerId);
}

/** Who her Ball can move: a ward raised since doesn't break the charm, but holds them where they are. */
export function dancersOf(players: readonly Player[], playerId: PlayerId): Player[] {
  return charmedBy(players, playerId).filter((player) => !isUntouchable(player));
}

/** How far along the race, for picking the leader among her charmed. */
export function progressOf(board: Board, player: Player): number {
  return pathReached(board, player.position, player.realmEntry);
}

/**
 * Charms `targetId` for `rounds` more (charms add up). Wards keep a new charm off but never break one; charmed during
 * their own turn, that turn doesn't count against it.
 */
export function charm(draft: Draft, by: PlayerId, targetId: PlayerId, rounds: number, cause: CharmCause): boolean {
  const target = playerIn(draft, targetId);
  if (!isRival(draft.players, by, targetId) || aimWard(target)) return false;
  const current = target.charm?.by === by ? target.charm : null;
  const ownTurn = draft.players[draft.state.currentPlayerIndex]?.id === targetId;
  const gained = rounds + (current === null && ownTurn ? 1 : 0);
  const total = (current?.rounds ?? 0) + gained;
  updatePlayer(draft, targetId, () => ({ charm: { by, rounds: total, dizzy: current?.dizzy ?? false } }));
  draft.events.push({ type: "charmed", playerId: targetId, by, rounds: total, gained: rounds, cause });
  return true;
}

/**
 * Ending a move within CHARM_RANGE of an Enchantress charms, whoever moved: a rival stopping near her, or every rival
 * near where she stops (not while her own Ball is moving them).
 */
export function charmOnLanding(draft: Draft, playerId: PlayerId): void {
  if (draft.charmPaused) return;
  const { board } = draft.state;
  const landed = playerIn(draft, playerId);
  // distanceBetween reads 0 for "no path between them" too: only the same tile counts as 0 here.
  const near = (a: Player, b: Player) => {
    if (!sameSpace(board, a.position, b.position)) return false;
    const distance = distanceBetween(board, a, b);
    return (distance > 0 || a.position === b.position) && distance <= CHARM_RANGE;
  };
  if (isEnchantress(landed)) {
    for (const rival of rivalsOf(draft.players, playerId)) {
      if (!isEnchantress(rival) && near(landed, rival)) {
        charm(draft, playerId, rival.id, CHARM_ROUNDS, "near");
      }
    }
    return;
  }
  for (const her of rivalsOf(draft.players, playerId)) {
    if (isEnchantress(her) && near(her, landed)) {
      charm(draft, her.id, playerId, CHARM_ROUNDS, "near");
    }
  }
}

/** A roll of someone under `spell` feeds the Enchantress who charmed them. */
export function feedOnRoll(draft: Draft, playerId: PlayerId, spell: Charm | null): void {
  if (!spell) return;
  const her = draft.players.find((player) => player.id === spell.by);
  if (!her || !isEnchantress(her)) return;
  const { gained, becameReady } = chargeInDraft(draft, her.id, CHARM_FEED);
  if (gained > 0) draft.events.push({ type: "charmFed", playerId: her.id, from: playerId, charge: gained });
  if (becameReady) announceReady(draft, her.id);
}

/** The Ball's dizziness, spent by the roll it shortens: the tiles to take off it. */
export function takeDizziness(draft: Draft, playerId: PlayerId): number {
  const { charm: spell } = playerIn(draft, playerId);
  if (!spell?.dizzy) return 0;
  updatePlayer(draft, playerId, () => ({ charm: { ...spell, dizzy: false } }));
  return DIZZY_TILES;
}

/** Tiles off the next roll of a charmed one after the Ball. */
export const DIZZY_TILES = 1;

/** One round of the charm gone as the charmed one's turn ends (or is lost). */
export function wearCharm(draft: Draft, playerId: PlayerId): void {
  const { charm: spell } = playerIn(draft, playerId);
  if (!spell) return;
  if (spell.rounds > 1) {
    updatePlayer(draft, playerId, () => ({ charm: { ...spell, rounds: spell.rounds - 1 } }));
    return;
  }
  updatePlayer(draft, playerId, () => ({ charm: null }));
  draft.events.push({ type: "charmFaded", playerId, by: spell.by });
}

/** Only the Elixir of Life (three Healing Herbs fused) breaks a charm. */
export function breakCharm(draft: Draft, playerId: PlayerId): void {
  const { charm: spell } = playerIn(draft, playerId);
  if (!spell) return;
  updatePlayer(draft, playerId, () => ({ charm: null }));
  draft.events.push({ type: "charmFaded", playerId, by: spell.by, broken: true });
}

/**
 * An attack aimed at `targetId` meets the Enchantress, if she is the target: a charmed attacker's is lost ("you can't
 * attack the one you love") and pays her; anyone else's goes through and charms them, unless her Love Shield turns it
 * onto one of her charmed, or stops it when there is none. Returns who it strikes, or null when lost.
 */
export function answerLove(draft: Draft, attackerId: PlayerId, targetId: PlayerId, aim: LoveAim): PlayerId | null {
  const her = playerIn(draft, targetId);
  if (attackerId === targetId || !isEnchantress(her)) return targetId;
  if (playerIn(draft, attackerId).charm?.by === her.id) {
    const energyGained = gainEnergy(draft, her.id, LOVE_ENERGY);
    draft.events.push({ type: "loveRefused", playerId: attackerId, targetId: her.id, energyGained, ...aim });
    return null;
  }
  charm(draft, her.id, attackerId, CHARM_ROUNDS, "aimed");
  const shield = playerIn(draft, her.id).enchantress.loveShield;
  return shield ? springShield(draft, her.id, attackerId, shield, aim) : targetId;
}

/** Her Love Shield, spent: the attack strikes her charmed leader (never the attacker), or nobody when she has none. */
function springShield(
  draft: Draft,
  herId: PlayerId,
  attackerId: PlayerId,
  shield: CardInstance,
  aim: LoveAim,
): PlayerId | null {
  const { board } = draft.state;
  const here = playerIn(draft, herId).position;
  const decoy = charmedBy(draft.players, herId)
    .filter((player) => player.id !== attackerId && sameSpace(board, player.position, here))
    .sort((a, b) => progressOf(board, b) - progressOf(board, a))[0];
  updatePlayer(draft, herId, (player) => ({
    enchantress: { ...player.enchantress, loveShield: null },
    discard: throwOnPile(player.discard, [shield]),
  }));
  const redirectedTo = decoy?.id ?? null;
  draft.events.push({ type: "loveShieldStruck", playerId: herId, attackerId, redirectedTo, ...aim });
  return redirectedTo;
}
