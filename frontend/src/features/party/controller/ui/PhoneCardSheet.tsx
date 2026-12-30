import { CARD_CATALOG, instanceCost } from "@/game/domain/cards/catalog";
import type { CardChoice } from "@/game/domain/cards/choice";
import { SCROLL_BREAK_ENERGY } from "@/game/domain/characters/scribe/contract";
import { DICE_SIDES } from "@/game/domain/core/dice";
import type { CardInstance, Element, Player } from "@/game/domain/types";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { playerColor } from "@/features/characters";
import { CardView } from "@/features/match/ui/cards/CardView";
import { cardText } from "@/features/match/ui/cards/cardText";
import type { RouletteBet } from "@/features/match/ui/cards/rouletteBets";
import { ELEMENT_NAME } from "@/features/match/ui/hud/effectCopy/tenzai";
import { Avatar } from "./Avatar";
import { PHONE } from "./phoneStyles";

interface PhoneCardSheetProps {
  card: CardInstance;
  reason: string | null;
  targets: readonly Player[];
  /** The Elemental Exchange: what it may turn into. */
  elements: readonly Element[];
  /** The Roulette's two colours. */
  bets: readonly RouletteBet[];
  onPlay: (choice: CardChoice) => void;
  onBreakScroll: (() => void) | null;
  /** Ways to hand the card over instead (see GiftButtons). */
  children?: ReactNode;
  onClose: () => void;
}

/** One card up close: its full text and what playing it asks (a die value, a target), or why it can't be played. */
export function PhoneCardSheet({
  card,
  reason,
  targets,
  elements,
  bets,
  onPlay,
  onBreakScroll,
  children,
  onClose,
}: PhoneCardSheetProps) {
  const { needsValue, targetsOpponent, targetsAlly } = CARD_CATALOG[card.cardId];
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={cardText(card.cardId, card.fused).name}
      className="animate-in fade-in fixed inset-0 z-40 flex flex-col justify-end bg-black/70 backdrop-blur-sm duration-200"
      onClick={onClose}
    >
      <section
        onClick={(event) => event.stopPropagation()}
        className="hud-panel animate-in slide-in-from-bottom-8 mx-auto flex max-h-[92dvh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-b-none p-4 pb-[max(1rem,env(safe-area-inset-bottom))] duration-300"
      >
        <div className="mx-auto w-48">
          <CardView cardId={card.cardId} fused={card.fused} surcharge={card.surcharge} expanded />
        </div>

        {card.scroll ? (
          <button type="button" disabled={!onBreakScroll} onClick={() => onBreakScroll?.()} className={PHONE.primary}>
            Rasgar · {SCROLL_BREAK_ENERGY} de energia
          </button>
        ) : reason ? (
          <p className="rounded-xl bg-white/[0.12] px-4 py-3 text-center text-sm font-semibold text-zinc-100">
            {reason}
          </p>
        ) : elements.length > 0 ? (
          <>
            <p className={cn(PHONE.label, "text-center")}>Vira qual elemento?</p>
            <div className="grid grid-cols-2 gap-2">
              {elements.map((element) => (
                <button key={element} type="button" onClick={() => onPlay({ element })} className={PHONE.primary}>
                  {ELEMENT_NAME[element]} dobrado
                </button>
              ))}
            </div>
          </>
        ) : bets.length > 0 ? (
          <>
            <p className={cn(PHONE.label, "text-center")}>Aposte numa cor</p>
            <div className="grid grid-cols-2 gap-2">
              {bets.map(({ colour, label, hits, tone }) => (
                <button
                  key={colour}
                  type="button"
                  onClick={() => onPlay({ colour })}
                  className={cn("rounded-2xl px-3 py-3 text-sm font-black text-white ring-1 ring-amber-300/60", tone)}
                >
                  {label}
                  <span className="mt-1 block text-xs font-semibold text-zinc-200">{hits}</span>
                </button>
              ))}
            </div>
          </>
        ) : needsValue ? (
          <>
            <p className={cn(PHONE.label, "text-center")}>Escolha o valor do dado</p>
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: DICE_SIDES }, (_, index) => index + 1).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => onPlay({ value })}
                  className={cn(PHONE.primary, "text-2xl")}
                >
                  {value}
                </button>
              ))}
            </div>
          </>
        ) : targetsOpponent || targetsAlly ? (
          <>
            <p className={cn(PHONE.label, "text-center")}>{targetsAlly ? "Escolha o aliado" : "Escolha o alvo"}</p>
            <ul className="flex flex-col gap-2">
              {targets.map((target) => (
                <li key={target.id}>
                  <button type="button" onClick={() => onPlay({ targetId: target.id })} className={PHONE.row}>
                    <Avatar name={target.name} color={playerColor(target.id)} className="size-9 text-base" />
                    <span className="min-w-0 flex-1 truncate text-base font-black">{target.name}</span>
                    <span className="font-mono text-xs text-zinc-200">casa {target.position}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <button type="button" onClick={() => onPlay({})} className={PHONE.primary}>
            Usar · {instanceCost(card)} de energia
          </button>
        )}

        {children}
        <button type="button" onClick={onClose} className={PHONE.secondary}>
          Guardar
        </button>
      </section>
    </div>
  );
}
