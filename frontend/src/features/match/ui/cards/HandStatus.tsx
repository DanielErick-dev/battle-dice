import type { ReactNode } from "react";
import { HAND_LIMIT } from "@/game/domain/cards/hand";
import { cn } from "@/lib/utils";
import { CardBack } from "./CardBack";
import { EnergyMeter } from "./EnergyMeter";

interface HandStatusProps {
  deckCount: number;
  handCount: number;
  energy: number;
  /** Extra player status shown under the energy (the character's ability). */
  status?: ReactNode;
  cardsLeft: number;
  canPlay: boolean;
}

/** Above the hand: the deck pile, then how full the hand is, the energy and the ability's status. */
export function HandStatus({ deckCount, handCount, energy, status, cardsLeft, canPlay }: HandStatusProps) {
  return (
    <div className="flex items-center gap-2">
      <DeckPile count={deckCount} />
      <div
        className="hud-panel flex flex-col items-end gap-1.5 px-3 py-2"
        title={`Você pode guardar até ${HAND_LIMIT} cartas. Use uma por turno, antes de rolar o dado.`}
      >
        <span className="text-[10px] font-bold tracking-[0.2em] text-zinc-400 uppercase">
          Mão {handCount}/{HAND_LIMIT}
        </span>
        <EnergyMeter energy={energy} />
        {status}
        {cardsLeft > 1 && canPlay && (
          <span className="text-[10px] font-black tracking-wider text-violet-200 uppercase">
            {cardsLeft} cartas neste turno
          </span>
        )}
      </div>
    </div>
  );
}

/** The player's deck, face down, with how many cards are left to draw. */
function DeckPile({ count }: { count: number }) {
  const layers = Math.min(3, count);
  return (
    <div
      className="relative w-12 sm:w-14"
      title={`Baralho: ${count} cartas para comprar`}
      aria-label={`Baralho com ${count} cartas`}
    >
      {count === 0 ? (
        <div className="aspect-[5/7] w-full rounded-xl border-2 border-dashed border-white/20" />
      ) : (
        Array.from({ length: layers }, (_, i) => (
          // Stacked a little up and to the left, the top card drawn last.
          <div key={i} className={cn(i > 0 && "absolute inset-0")} style={{ translate: `${-i * 2}px ${-i * 2}px` }}>
            <CardBack className="shadow-lg" />
          </div>
        ))
      )}
      <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200 ring-1 ring-amber-300/40">
        {count}
      </span>
    </div>
  );
}
