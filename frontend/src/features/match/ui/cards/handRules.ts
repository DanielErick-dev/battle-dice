import type { CardChoice } from "@/game/domain/cards/choice";
import { CARD_CATALOG, type CardId } from "@/game/domain/cards/catalog";
import { HAND_LIMIT, SACRIFICE_ENERGY } from "@/game/domain/cards/hand";
import type { Player } from "@/game/domain/types";

/** A full-screen pick a card still needs before it's played, in the order they're asked. */
export type HandPick = "blessings" | "clauses" | "sacrifices" | "dance" | "beast";

/** The first pick `choice` still lacks for this card, or null when it can be played as it is. */
export function missingPick(cardId: CardId, choice: CardChoice): HandPick | null {
  const { blessingPicks, clauses, sacrifices, danceReach, picksBeast, picksForm } = CARD_CATALOG[cardId];
  if ((picksBeast && !choice.beastId) || (picksForm && !choice.form)) return "beast";
  if (blessingPicks && !choice.blessings) return "blessings";
  if (clauses && !choice.clauses) return "clauses";
  if (sacrifices && !choice.sacrificeUids) return "sacrifices";
  if (danceReach && !choice.dance) return "dance";
  return null;
}

/** The card asks for a value, a target, a colour or an element in its side panel, so a second click can't play it. */
export function needsChoiceToPlay(cardId: CardId): boolean {
  const { needsValue, targetsOpponent, targetsAlly, picksColour } = CARD_CATALOG[cardId];
  return Boolean(needsValue || targetsOpponent || targetsAlly || picksColour) || cardId === "elementalExchange";
}

/** The player can trade SACRIFICE_ENERGY for a card off the deck right now. */
export function canSacrificeEnergy(player: Player): boolean {
  return (
    player.energy >= SACRIFICE_ENERGY &&
    player.hand.length < HAND_LIMIT &&
    player.deck.length + player.discard.length > 0
  );
}

/** How far each card tucks under the one above, so a full hand (eight) still fits on screen. */
export function handOverlap(shown: number): string {
  if (shown > 6) return "-mt-28 sm:-mt-[9.6rem]";
  if (shown > 4) return "-mt-24 sm:-mt-[8.5rem]";
  if (shown > 3) return "-mt-24 sm:-mt-32";
  return "-mt-16 sm:-mt-20";
}

/** After which real card each Corrupted Card goes (-1 = on top), spread so they read as having crept in. */
export function corruptedSlots(cards: number, corrupted: number): number[] {
  return Array.from({ length: corrupted }, (_, index) =>
    cards === 0 ? -1 : Math.min(cards - 1, Math.floor(((index + 1) * cards) / (corrupted + 1))),
  );
}

/** Adds `item` while there's room or takes it back out; full, the same array comes back so React skips the render. */
export function togglePick<T>(picked: T[], item: T, max: number): T[] {
  if (picked.includes(item)) return picked.filter((held) => held !== item);
  return picked.length < max ? [...picked, item] : picked;
}
