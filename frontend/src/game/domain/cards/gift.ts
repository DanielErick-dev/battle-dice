import { alliesOf } from "../core/teams";
import { playerIn, updatePlayer, type Draft } from "../core/draft";
import { GameRuleError, type GameErrorCode } from "../core/errors";
import { CARD_CATALOG } from "./catalog";
import { HAND_LIMIT } from "./hand";
import type { CardInstance, GameState, Player, PlayerId } from "../core/state";

/** Energy a card handed to a teammate costs whoever gives it. */
export const GIFT_ENERGY = 1;

export type GiftTable = Pick<GameState, "players" | "cardGivenThisTurn">;

/** Why `giver` can't hand `card` to `allyId`, null when they can; shared with the UI. */
export function giftBlocker(
  { players, cardGivenThisTurn }: GiftTable,
  giver: Player,
  card: CardInstance,
  allyId: PlayerId,
): GameErrorCode | null {
  const ally = alliesOf(players, giver.id).find(({ id }) => id === allyId);
  if (!ally) return "NO_ALLY";
  if (card.scroll) return "SEALED_SCROLL";
  if (cardGivenThisTurn) return "CARD_ALREADY_GIVEN";
  if (giver.energy < GIFT_ENERGY) return "NOT_ENOUGH_ENERGY";
  const { exclusive } = CARD_CATALOG[card.cardId];
  if (exclusive && exclusive !== ally.ability) return "NOT_YOUR_CARD";
  return ally.hand.length >= HAND_LIMIT ? "ALLY_HAND_FULL" : null;
}

/** One card a turn from hand to hand, on top of the turn's card. */
export function giveToAlly(draft: Draft, playerId: PlayerId, allyId: PlayerId, cardUid: string): void {
  const giver = playerIn(draft, playerId);
  const card = giver.hand.find(({ uid }) => uid === cardUid);
  if (!card) throw new GameRuleError("UNKNOWN_CARD");
  const { cardGivenThisTurn } = draft.state;
  const blocker = giftBlocker({ players: draft.players, cardGivenThisTurn }, giver, card, allyId);
  if (blocker) throw new GameRuleError(blocker);
  updatePlayer(draft, playerId, ({ energy, hand }) => ({
    energy: energy - GIFT_ENERGY,
    hand: hand.filter(({ uid }) => uid !== cardUid),
  }));
  updatePlayer(draft, allyId, ({ hand }) => ({ hand: [...hand, card] }));
  draft.events.push({ type: "cardGiven", playerId, targetId: allyId, card, energy: GIFT_ENERGY });
}
