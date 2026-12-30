import { GIFT_ENERGY, giftBlocker } from "@/game/domain/cards/gift";
import { alliesOf } from "@/game/domain/core/teams";
import type { CardInstance, Player, PlayerId } from "@/game/domain/types";
import { ERROR_MESSAGES } from "../../model/matchStore";

/** Handing a card to a teammate, open while the player may act. */
export interface CardGift {
  /** This turn's was already handed over. */
  used: boolean;
  onGive: (cardUid: string, allyId: PlayerId) => void;
}

interface GiftButtonsProps {
  gift: CardGift | null;
  card: CardInstance;
  player: Player;
  players: readonly Player[];
  className: string;
  /** Called as the card leaves the hand, to put its panel away. */
  onGiven: () => void;
}

/** One button per teammate; one who can't take the card says why instead. */
export function GiftButtons({ gift, card, player, players, className, onGiven }: GiftButtonsProps) {
  if (!gift || card.scroll) return null;
  return alliesOf(players, player.id).map((ally) => {
    const blocker = giftBlocker({ players, cardGivenThisTurn: gift.used }, player, card, ally.id);
    return (
      <div key={ally.id} className="flex flex-col gap-1">
        <button
          type="button"
          disabled={blocker !== null}
          onClick={() => {
            onGiven();
            gift.onGive(card.uid, ally.id);
          }}
          className={className}
        >
          Passar para {ally.name} · {GIFT_ENERGY} de energia
        </button>
        {blocker && <p className="text-[11px] text-zinc-300">{giftReason(blocker, ally.name)}</p>}
      </div>
    );
  });
}

function giftReason(blocker: NonNullable<ReturnType<typeof giftBlocker>>, ally: string): string {
  if (blocker === "NOT_YOUR_CARD") return `${ally} não pode usar essa carta.`;
  if (blocker === "ALLY_HAND_FULL") return `A mão de ${ally} está cheia.`;
  if (blocker === "NOT_ENOUGH_ENERGY") return "Falta energia para passar.";
  return ERROR_MESSAGES[blocker];
}
