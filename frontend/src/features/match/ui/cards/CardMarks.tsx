import type { CardInstance } from "@/game/domain/types";

/** The glow over a held card that says it's poisoned. */
export function CardMarks({ card }: { card: CardInstance }) {
  if (!card.poisoned) return null;
  return (
    <span
      title="Envenenada: jogada, o efeito vira contra você"
      className="pointer-events-none absolute inset-0 rounded-xl shadow-[0_0_18px_4px_rgba(132,204,22,0.55)] ring-2 ring-lime-400/80"
    >
      <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-lime-600 px-2 py-0.5 text-[9px] font-black tracking-wider whitespace-nowrap text-white uppercase shadow">
        Envenenada
      </span>
    </span>
  );
}
