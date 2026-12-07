import type { CardInstance } from "@/game/domain/types";

/** The glows over a held card that say it's poisoned or will turn to dust. */
export function CardMarks({ card }: { card: CardInstance }) {
  return (
    <>
      {card.poisoned && (
        <span
          title="Envenenada: jogada, o efeito vira contra você"
          className="pointer-events-none absolute inset-0 rounded-xl shadow-[0_0_18px_4px_rgba(132,204,22,0.55)] ring-2 ring-lime-400/80"
        >
          <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-lime-600 px-2 py-0.5 text-[9px] font-black tracking-wider whitespace-nowrap text-white uppercase shadow">
            Envenenada
          </span>
        </span>
      )}
      {/* Brought back by Resurrection: a ghostly teal glow, and a warning it won't come back again. */}
      {card.risen && (
        <span
          title="Ressuscitada: vira pó quando sair da mão"
          className="pointer-events-none absolute inset-0 rounded-xl shadow-[0_0_18px_4px_rgba(45,212,191,0.55)] ring-2 ring-teal-300/80"
        >
          <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-teal-500 px-2 py-0.5 text-[9px] font-black tracking-wider whitespace-nowrap text-white uppercase shadow">
            Vira pó
          </span>
        </span>
      )}
    </>
  );
}
