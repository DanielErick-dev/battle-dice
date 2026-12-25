import { rivalsOf } from "../../core/teams";
import { aimAbility } from "../../abilities/aim";
import { CARD_CATALOG } from "../../cards/catalog";
import { pushPath } from "../../board/paths";
import { GameRuleError } from "../../core/errors";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { randomId, shuffle } from "../../core/random";
import type { CardInstance, PlayerId } from "../../core/state";

/** What sacrificing a Sealed Scroll costs, and how many cards the false one poisons. */
export const SCROLL_BREAK_ENERGY = 3;
export const FALSE_SCROLL_POISON = 2;
/** A poisoned card that neither aims nor throws dice throws its player back this far instead. */
export const POISON_BACKLASH = 3;

/** A card the poison can take: an ordinary one (no relic, no character's own, no scroll), not already poisoned. */
export function poisonable(card: CardInstance): boolean {
  const definition = CARD_CATALOG[card.cardId];
  return !card.poisoned && !card.scroll && !definition.relic && !definition.exclusive && !definition.token;
}

/** `count` random poisonable cards of `playerId`'s hand turn poisonous; returns how many did. */
export function poisonCards(draft: Draft, playerId: PlayerId, owner: PlayerId, count: number): number {
  const { hand } = playerIn(draft, playerId);
  const picked = new Set(
    shuffle(hand.filter(poisonable), draft.random)
      .slice(0, count)
      .map((card) => card.uid),
  );
  if (picked.size === 0) return 0;
  updatePlayer(draft, playerId, (player) => ({
    hand: player.hand.map((card) => (picked.has(card.uid) ? { ...card, poisoned: true } : card)),
  }));
  draft.events.push({ type: "cardsPoisoned", playerId, owner, count: picked.size });
  return picked.size;
}

function scroll(draft: Draft, owner: PlayerId, genuine: boolean): CardInstance {
  return { uid: randomId(draft.random), cardId: "sealedScroll", scroll: { owner, genuine } };
}

function shuffleHand(draft: Draft, playerId: PlayerId): void {
  updatePlayer(draft, playerId, (player) => ({ hand: shuffle(player.hand, draft.random) }));
}

/** Poisoned Contract: two identical Sealed Scrolls into the target's hand (past its limit if need be), shuffled in. */
export function signContract(draft: Draft, playerId: PlayerId, targetId: PlayerId | undefined): void {
  const target = rivalsOf(draft.players, playerId).find((player) => player.id === targetId);
  if (!target) throw new GameRuleError("INVALID_TARGET");
  const aim = aimAbility(draft, playerId, target, "poisonedContract");
  // Turned by Themis, a contract has no one to bind: it only fails.
  if (!aim || aim.turned) return;
  const scrolls = [scroll(draft, playerId, true), scroll(draft, playerId, false)];
  // A contract already in hand is replaced, not doubled.
  updatePlayer(draft, target.id, (player) => ({
    hand: [...player.hand.filter((card) => card.scroll?.owner !== playerId), ...scrolls],
  }));
  shuffleHand(draft, target.id);
  draft.events.push({ type: "contractSigned", playerId, targetId: target.id });
}

/** Their turn starting with someone's scrolls in hand: one more card poisoned per contract. */
export function spreadPoison(draft: Draft, playerId: PlayerId): void {
  const owners = new Set(
    playerIn(draft, playerId)
      .hand.flatMap((card) => (card.scroll ? [card.scroll.owner] : []))
      .filter((owner) => owner !== playerId),
  );
  for (const owner of owners) poisonCards(draft, playerId, owner, 1);
}

/** A Sealed Scroll torn (for energy, or free when `forced`): the true ends the contract, the false spreads poison. */
export function breakScroll(draft: Draft, playerId: PlayerId, cardUid: string, forced = false): void {
  const holder = playerIn(draft, playerId);
  const card = holder.hand.find((candidate) => candidate.uid === cardUid);
  if (!card?.scroll) throw new GameRuleError("NOT_A_SCROLL");
  if (!forced && holder.energy < SCROLL_BREAK_ENERGY) throw new GameRuleError("NOT_ENOUGH_ENERGY");
  const { owner, genuine } = card.scroll;
  if (!forced) updatePlayer(draft, playerId, (player) => ({ energy: player.energy - SCROLL_BREAK_ENERGY }));
  draft.events.push({ type: "scrollBroken", playerId, owner, genuine, forced });
  if (genuine) {
    updatePlayer(draft, playerId, (player) => ({
      hand: player.hand.filter((held) => held.scroll?.owner !== owner),
    }));
    return;
  }
  poisonCards(draft, playerId, owner, FALSE_SCROLL_POISON);
  updatePlayer(draft, playerId, (player) => ({
    // Same uid as the one torn: a fresh one would tell the true scroll apart.
    hand: [...player.hand.filter((held) => held.uid !== cardUid), { ...scroll(draft, owner, false), uid: cardUid }],
  }));
  shuffleHand(draft, playerId);
}

/** How a poisoned card turns on its player: aimed ones hit them, dice ones walk their next roll back, the rest throw them back. */
export function poisonBacklash(draft: Draft, playerId: PlayerId, card: CardInstance): "self" | "done" {
  draft.events.push({ type: "poisonBacklash", playerId, cardId: card.cardId });
  const definition = CARD_CATALOG[card.cardId];
  if (definition.targetsOpponent) return "self";
  if (definition.dice !== null) {
    updatePlayer(draft, playerId, (player) => ({ reversedRolls: player.reversedRolls + 1 }));
    return "done";
  }
  const player = playerIn(draft, playerId);
  const path = pushPath(draft.state.board, player.position, POISON_BACKLASH, player.realmEntry);
  if (path.length > 0) {
    draft.events.push({ type: "playerPushed", playerId, by: playerId, path });
    updatePlayer(draft, playerId, () => ({ position: path.at(-1) ?? player.position }));
  }
  return "done";
}
