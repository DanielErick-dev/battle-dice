import { crossSpecters } from "../warden/specters";
import { rivalsOf } from "../../core/teams";
import { looseCards } from "../../cards/hand";
import { cardCost, rarityLevel, type CardId } from "../../cards/catalog";
import { feedCondenser, openGraveyard, raidPiles } from "./condenser";
import { throwOnPile } from "../../cards/decks";
import { GameRuleError, type GameErrorCode } from "../../core/errors";
import { moveTo, playerIn, updatePlayer, type Draft } from "../../core/draft";
import { isUntouchable } from "../../core/playerStatus";
import { isCovered, type CoverTable } from "../../board/cover";
import { resolveLanding } from "../../board/landing";
import { cutWalk, meetBarrier, stopsDead } from "../../board/barriers";
import { moveOther } from "../../board/march";
import type { TileId } from "../../board/types";
import type { CardInstance, Player, PlayerId } from "../../core/state";
import {
  corruptGift,
  isNegativeTile,
  isPositiveTile,
  OPUS_INVERSION_TURNS,
  startInversion,
  tableOf,
  tileAhead,
  type TileTable,
  turnInHerFavour,
} from "./inversion";

/** How far ahead the Catalytic Step and the Polarity Contamination look for their tile. */
export const ALCHEMY_REACH = 12;
/** Cards the Graveyard Raider and the Magnum Opus take from anyone's graveyard. */
export const RAIDER_PICKS = 2;
export const OPUS_PICKS = 3;

type AlchemyTable = TileTable & CoverTable;

/** A tile under fire, snow, a seal or a mark has neither harm nor gift to work with. */
const harmInReach = (table: AlchemyTable, tile: TileId) => !isCovered(table, tile) && isNegativeTile(table, tile);
const giftInReach = (table: AlchemyTable, tile: TileId) => !isCovered(table, tile) && isPositiveTile(table, tile);

/** Why one of her cards can't be played right now (the board, not the target: see strictEquivalence). */
export function alchemyBlocker(
  table: AlchemyTable & { players: readonly Player[] },
  player: Player,
  cardId: CardId,
): GameErrorCode | null {
  switch (cardId) {
    case "catalyticStep":
      return harmAhead(table, player) ? null : "NO_HARM_TILE_AHEAD";
    case "strictEquivalence":
      return harmInReach(table, player.position) ? null : "NOT_ON_HARM_TILE";
    case "graveyardRaider":
      return raidPiles(table.players, { owner: player.id, picks: RAIDER_PICKS, own: false }).picks > 0
        ? null
        : "GRAVEYARDS_EMPTY";
    default:
      return null;
  }
}

/** Why one of her aimed cards can't be thrown at `target` right now. */
export function alchemyAimBlocker(
  table: AlchemyTable,
  player: Player,
  target: Player,
  cardId: CardId,
): GameErrorCode | null {
  if (cardId === "polarityContamination") return giftAhead(table, target) ? null : "NO_GIFT_TILE_AHEAD";
  if (cardId !== "strictEquivalence") return null;
  if (!harmInReach(table, player.position)) return "NOT_ON_HARM_TILE";
  return harmInReach(table, target.position) ? "TARGET_ON_HARM_TILE" : null;
}

function harmAhead(table: AlchemyTable, player: Player) {
  return tileAhead(table.board, player, ALCHEMY_REACH, (tile) => harmInReach(table, tile));
}

function giftAhead(table: AlchemyTable, target: Player) {
  return tileAhead(table.board, target, ALCHEMY_REACH, (tile) => giftInReach(table, tile));
}

/** Catalytic Step: on to the first harm ahead, which turns into its opposite boon for her. */
export function catalyticStep(draft: Draft, playerId: PlayerId): void {
  const found = harmAhead(tableOf(draft), playerIn(draft, playerId));
  if (!found) throw new GameRuleError("NO_HARM_TILE_AHEAD");
  if (!walkTo(draft, playerId, found.path)) return;
  turnInHerFavour(draft, playerId, found.tile);
}

/** Polarity Contamination: the target runs on to the nearest gift ahead of them, which turns into its harm; turned on someone with none, it fizzles. */
export function contaminate(draft: Draft, playerId: PlayerId, targetId: PlayerId): void {
  const found = giftAhead(tableOf(draft), playerIn(draft, targetId));
  if (!found || !walkTo(draft, targetId, found.path)) return;
  moveOther(draft, targetId, () => corruptGift(draft, targetId, found.tile, playerId));
}

/** Strict Equivalence: she on a harm, the target off one, they trade places; it strikes them and turns for her (or it fizzles). */
export function strictEquivalence(draft: Draft, playerId: PlayerId, targetId: PlayerId): void {
  const self = playerIn(draft, playerId);
  const target = playerIn(draft, targetId);
  if (alchemyAimBlocker(tableOf(draft), self, target, "strictEquivalence")) return;
  const harm = self.position;
  draft.events.push(
    { type: "cardTeleported", playerId, from: harm, to: target.position },
    { type: "cardTeleported", playerId: targetId, from: target.position, to: harm },
  );
  updatePlayer(draft, playerId, () => ({ position: target.position, realmEntry: target.realmEntry }));
  updatePlayer(draft, targetId, () => ({ position: harm, realmEntry: self.realmEntry }));
  // Her boon first, read off the harm while it's still there (a hidden trap moves once it strikes).
  turnInHerFavour(draft, playerId, harm);
  moveOther(draft, targetId, () => resolveLanding(draft, targetId, harm));
}

/** The Magnum Opus: her hand burnt, each opponent's best card gone, three picks from any graveyard, a long Inversion. */
export function magnumOpus(draft: Draft, playerId: PlayerId): void {
  const burnt = looseCards(playerIn(draft, playerId).hand);
  updatePlayer(draft, playerId, (player) => ({
    hand: player.hand.filter((card) => card.scroll),
    discard: throwOnPile(player.discard, burnt),
  }));
  const taken: { from: PlayerId; card: CardInstance }[] = [];
  for (const opponent of rivalsOf(draft.players, playerId).filter((player) => !isUntouchable(player))) {
    const best = bestCard(looseCards(opponent.hand));
    if (!best) continue;
    updatePlayer(draft, opponent.id, (player) => ({
      hand: player.hand.filter((card) => card.uid !== best.uid),
      discard: throwOnPile(player.discard, [best]),
    }));
    taken.push({ from: opponent.id, card: best });
  }
  draft.events.push({ type: "magnumOpus", playerId, burnt, taken });
  feedCondenser(draft, burnt.length + taken.length);
  startInversion(draft, playerId, OPUS_INVERSION_TURNS);
  openGraveyard(draft, playerId, OPUS_PICKS, false);
}

export function raidGraveyards(draft: Draft, playerId: PlayerId): void {
  openGraveyard(draft, playerId, RAIDER_PICKS, false);
}

/** The rarest card, the dearest among equals (relics count as the rarest there is). */
function bestCard(hand: readonly CardInstance[]): CardInstance | null {
  const score = (card: CardInstance) => rarityLevel(card.cardId) * 100 + cardCost(card.cardId);
  return [...hand].sort((a, b) => score(b) - score(a))[0] ?? null;
}

/** Walks `path` through shadow traps, as far as nothing stands in the way; true when it reached its end. */
function walkTo(draft: Draft, playerId: PlayerId, path: readonly number[]): boolean {
  const cut = cutWalk(draft, playerId, path);
  if (cut.path.length > 0) {
    draft.events.push({ type: "playerMoved", playerId, path: cut.path });
    moveTo(draft, playerId, cut.path.at(-1) ?? playerIn(draft, playerId).position);
    crossSpecters(draft, playerId, cut.path);
  }
  meetBarrier(draft, playerId, cut);
  return !stopsDead(cut) && cut.path.length === path.length;
}
