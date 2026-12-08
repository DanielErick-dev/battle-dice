import type { CardId } from "@/game/domain/cards/catalog";
import { SACRIFICE_ENERGY } from "@/game/domain/cards/hand";
import { FUSION_COPIES } from "@/game/domain/cards/fusion";
import { CARD_TEXT, cardText } from "./cardText";

interface HandOffersProps {
  /** Trading energy for a card is open now; null hides the button. */
  onSacrifice: (() => void) | null;
  emptyHand: boolean;
  /** Cards with three plain copies in hand. */
  fusible: readonly CardId[];
  onFuse: ((cardId: CardId) => void) | null;
}

/** Above the hand: the energy-for-a-card trade, a hint when the hand is empty, and the fusions on offer. */
export function HandOffers({ onSacrifice, emptyHand, fusible, onFuse }: HandOffersProps) {
  return (
    <>
      {onSacrifice && (
        <button
          type="button"
          onClick={() => onSacrifice()}
          title={`Gaste ${SACRIFICE_ENERGY} de energia para comprar uma carta do seu baralho.`}
          className="hud-panel px-3 py-1.5 text-[10px] font-black tracking-wider text-amber-200 uppercase transition hover:brightness-125 active:scale-95"
        >
          Sacrificar {SACRIFICE_ENERGY} de energia → 1 carta
        </button>
      )}

      {emptyHand && (
        <p className="hud-panel max-w-40 px-3 py-2 text-right text-[11px] text-zinc-400">
          Pare numa casa <span className="font-bold text-amber-300">Carta</span> para comprar.
        </p>
      )}

      {/* Three of a kind: they can fuse into one far stronger card, free and on top of the turn's card. */}
      {fusible.map((cardId) => (
        <button
          key={cardId}
          type="button"
          onClick={() => onFuse?.(cardId)}
          title={`${FUSION_COPIES} ${CARD_TEXT[cardId].name} viram 1 ${cardText(cardId, true).name}: ${cardText(cardId, true).description}`}
          className="animate-in fade-in slide-in-from-right-4 rounded-xl bg-gradient-to-r from-amber-500 via-orange-600 to-fuchsia-600 px-3 py-2 text-[11px] font-black tracking-wider text-white uppercase shadow-[0_0_16px_rgba(249,115,22,0.6)] transition hover:brightness-110 active:scale-95"
        >
          Fundir {FUSION_COPIES}× {CARD_TEXT[cardId].name} → {cardText(cardId, true).name}
        </button>
      ))}
    </>
  );
}
