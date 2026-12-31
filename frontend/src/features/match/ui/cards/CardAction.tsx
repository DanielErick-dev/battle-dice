import type { CardChoice } from "@/game/domain/cards/choice";
import { CARD_CATALOG, instanceCost } from "@/game/domain/cards/catalog";
import { SCROLL_BREAK_ENERGY } from "@/game/domain/characters/scribe/contract";
import { DICE_SIDES } from "@/game/domain/core/dice";
import type { CardInstance, Element, Player } from "@/game/domain/types";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { RouletteBet } from "./rouletteBets";
import { ELEMENT_NAME } from "../hud/effectCopy/tenzai";

interface CardActionProps {
  card: CardInstance;
  reason: string | null;
  opponents: readonly Player[];
  /** The Elemental Exchange: what it may turn into. */
  elements: readonly Element[];
  /** The Roulette's two colours. */
  bets: readonly RouletteBet[];
  onPlay: (choice: CardChoice) => void;
  /** A Sealed Scroll: tears it up; null when it isn't the player's moment. */
  onBreakScroll: (() => void) | null;
  energy: number;
  /** Ways to hand the card over instead (see GiftButtons). */
  children?: ReactNode;
  onClose: () => void;
}

/** Beside the pulled-out card: why it can't be played, the choice it needs, or that a second click plays it. */
export function CardAction({
  card,
  reason,
  opponents,
  elements,
  bets,
  onPlay,
  onBreakScroll,
  energy,
  children,
  onClose,
}: CardActionProps) {
  const definition = CARD_CATALOG[card.cardId];
  const button =
    "rounded-lg bg-orange-700 px-3 py-2 text-xs font-black tracking-wider text-white uppercase transition hover:bg-orange-600 active:scale-95";

  return (
    <div className="hud-panel animate-in fade-in slide-in-from-right-4 absolute top-6 right-full z-30 mr-3 flex w-52 flex-col gap-2 p-3 duration-200">
      <button
        type="button"
        onClick={onClose}
        aria-label="Guardar a carta"
        className="absolute top-1 right-2 text-sm text-zinc-500 hover:text-zinc-200"
      >
        ×
      </button>
      {card.scroll ? (
        <>
          <p className="pr-3 text-[11px] text-zinc-300">
            Um dos dois é falso. Rasgar custa {SCROLL_BREAK_ENERGY} de energia.
          </p>
          <button
            type="button"
            disabled={!onBreakScroll || energy < SCROLL_BREAK_ENERGY}
            onClick={() => onBreakScroll?.()}
            className={cn(button, "bg-lime-700 hover:bg-lime-600 disabled:opacity-40")}
          >
            Rasgar · {SCROLL_BREAK_ENERGY} de energia
          </button>
        </>
      ) : reason ? (
        <p className="pr-3 text-xs font-semibold text-zinc-300">{reason}</p>
      ) : elements.length > 0 ? (
        <>
          <p className="text-[11px] font-bold tracking-wider text-zinc-300 uppercase">Vira qual elemento?</p>
          {elements.map((element) => (
            <button key={element} type="button" onClick={() => onPlay({ element })} className={button}>
              {ELEMENT_NAME[element]} em dobro
            </button>
          ))}
        </>
      ) : bets.length > 0 ? (
        <>
          <p className="text-[11px] font-bold tracking-wider text-zinc-300 uppercase">Aposte numa cor</p>
          {bets.map(({ colour, label, hits, tone }) => (
            <button
              key={colour}
              type="button"
              onClick={() => onPlay({ colour })}
              className={cn(button, "ring-1 ring-amber-300/60", tone)}
            >
              {label}
              <span className="mt-0.5 block text-[10px] font-semibold tracking-normal text-zinc-200 normal-case">
                {hits}
              </span>
            </button>
          ))}
        </>
      ) : definition.needsValue ? (
        <>
          <p className="text-[11px] font-bold tracking-wider text-zinc-300 uppercase">Escolha o valor</p>
          <div className="grid grid-cols-6 gap-1">
            {Array.from({ length: DICE_SIDES }, (_, i) => i + 1).map((value) => (
              <button key={value} type="button" onClick={() => onPlay({ value })} className={cn(button, "px-0")}>
                {value}
              </button>
            ))}
          </div>
        </>
      ) : definition.targetsOpponent || definition.targetsAlly ? (
        <>
          <p className="text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
            {definition.targetsAlly ? "Escolha o aliado" : "Escolha o alvo"}
          </p>
          {opponents.map((opponent) => (
            <button
              key={opponent.id}
              type="button"
              onClick={() => onPlay({ targetId: opponent.id })}
              className={button}
            >
              {opponent.name}
            </button>
          ))}
        </>
      ) : (
        <>
          <p className="pr-3 text-[11px] text-zinc-300">Clique na carta de novo para usar, ou aqui:</p>
          <button type="button" onClick={() => onPlay({})} className={button}>
            Usar · {instanceCost(card)} de energia
          </button>
        </>
      )}
      {children}
    </div>
  );
}
