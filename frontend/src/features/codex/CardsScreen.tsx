"use client";

import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cardCost, type CardId, type Rarity } from "@/game/domain/cards/catalog";
import { CardView } from "@/features/match/ui/cards/CardView";
import { cardText, RARITY_LABEL } from "@/features/match/ui/cards/cardText";
import { MenuPage } from "@/features/menu/ui/MenuShell";
import { cn } from "@/lib/utils";
import { cardGroups, filterGroups, fuses } from "./cardCollection";

const RARITIES = Object.keys(RARITY_LABEL) as Rarity[];

/** Every card in the game, by whose deck it's in; one opens up large, its fused form beside it. */
export function CardsScreen() {
  const groups = useMemo(() => cardGroups(), []);
  const [group, setGroup] = useState<string | null>(null);
  const [rarity, setRarity] = useState<Rarity | null>(null);
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<CardId | null>(null);
  const wanted = useDeferredValue(search);
  const shown = useMemo(() => filterGroups(groups, { search: wanted, rarity, group }), [groups, wanted, rarity, group]);
  const order = shown.flatMap(({ cards }) => cards);
  const total = groups.reduce((sum, { cards }) => sum + cards.length, 0);

  return (
    <MenuPage title="Cartas" subtitle={`${order.length} de ${total} cartas do jogo.`} wide>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex h-11 w-full items-center gap-2 rounded-xl bg-white/[0.06] px-3 ring-1 ring-white/15 focus-within:ring-amber-300/70 sm:w-72">
            <Search className="size-4 shrink-0 text-zinc-300" aria-hidden />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nome ou efeito"
              aria-label="Buscar cartas"
              className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-400"
            />
          </label>
          <div role="group" aria-label="Raridade" className="flex flex-wrap gap-1.5">
            {RARITIES.map((id) => (
              <Chip key={id} active={rarity === id} onClick={() => setRarity(rarity === id ? null : id)}>
                {RARITY_LABEL[id]}
              </Chip>
            ))}
          </div>
        </div>
        <div role="group" aria-label="Baralho" className="hud-scroll flex gap-1.5 overflow-x-auto p-1">
          <Chip active={group === null} onClick={() => setGroup(null)}>
            Todas
          </Chip>
          {groups.map(({ id, title, color }) => (
            <Chip key={id} active={group === id} color={color} onClick={() => setGroup(group === id ? null : id)}>
              {title}
            </Chip>
          ))}
        </div>
      </div>

      {shown.length === 0 && <p className="py-16 text-center text-zinc-300">Nenhuma carta com esses filtros.</p>}
      {shown.map(({ id, title, color, cards }) => (
        // Off screen, a deck's cards cost nothing to lay out or paint.
        <section
          key={id}
          aria-labelledby={`deck-${id}`}
          className="flex flex-col gap-4 [contain-intrinsic-size:auto_24rem] [content-visibility:auto]"
        >
          <h2
            id={`deck-${id}`}
            className="flex items-center gap-3 text-sm font-black tracking-[0.2em] text-zinc-100 uppercase"
          >
            <span aria-hidden className="h-5 w-1 rounded-full" style={{ background: color }} />
            {title}
            <span className="text-xs font-semibold tracking-normal text-zinc-400">{cards.length}</span>
          </h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-4 p-1 sm:grid-cols-[repeat(auto-fill,minmax(12rem,1fr))]">
            {cards.map((card) => (
              <li key={card.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(card.id)}
                  aria-label={`Ver ${cardText(card.id).name}`}
                  className="block w-full rounded-xl text-left transition duration-200 hover:-translate-y-1.5 focus-visible:outline-2 focus-visible:outline-amber-300"
                >
                  <CardView cardId={card.id} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {openId && <CardCloseUp cardId={openId} order={order.map(({ id }) => id)} onOpen={setOpenId} />}
    </MenuPage>
  );
}

function Chip({
  active,
  color,
  onClick,
  children,
}: {
  active: boolean;
  color?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-xs font-bold whitespace-nowrap ring-1 transition",
        active
          ? "bg-white/20 text-white ring-white/50"
          : "bg-white/[0.04] text-zinc-300 ring-white/10 hover:bg-white/10",
      )}
    >
      {color && <span aria-hidden className="size-2 rounded-full" style={{ background: color }} />}
      {children}
    </button>
  );
}

interface CardCloseUpProps {
  cardId: CardId;
  /** The cards on the page as they're filtered: the arrows walk through them. */
  order: readonly CardId[];
  onOpen: (cardId: CardId | null) => void;
}

/** One card large, over the page; a native dialog, so it traps focus and Esc closes it. */
function CardCloseUp({ cardId, order, onOpen }: CardCloseUpProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const at = order.indexOf(cardId);
  const step = (by: number) => {
    const next = order[(at + by + order.length) % order.length];
    if (next) onOpen(next);
  };
  const cost = cardCost(cardId);
  const arrow =
    "grid size-11 shrink-0 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/20 transition hover:bg-white/20";

  return (
    <dialog
      ref={dialog}
      onClose={() => onOpen(null)}
      onClick={(event) => event.target === dialog.current && dialog.current?.close()}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") step(-1);
        if (event.key === "ArrowRight") step(1);
      }}
      aria-label={cardText(cardId).name}
      className="m-auto max-h-[96dvh] max-w-none overflow-y-auto bg-transparent p-4 text-white backdrop:bg-black/85 backdrop:backdrop-blur-sm"
    >
      <div className="flex flex-col items-center gap-5">
        <div className="flex items-center gap-3 sm:gap-6">
          <button type="button" onClick={() => step(-1)} aria-label="Carta anterior" className={arrow}>
            <ChevronLeft className="size-5" />
          </button>
          {/* Zoomed rather than widened: the card's lettering grows along with it. */}
          <div key={cardId} className="animate-in zoom-in-95 fade-in w-44 duration-200 [zoom:1.25] sm:[zoom:1.9]">
            <CardView cardId={cardId} expanded />
          </div>
          {fuses(cardId) && (
            <div className="hidden w-44 [zoom:1.3] lg:block">
              <p className="mb-2 text-center text-[10px] font-black tracking-widest text-amber-200 uppercase">
                3 iguais se fundem em
              </p>
              <CardView cardId={cardId} fused expanded />
            </div>
          )}
          <button type="button" onClick={() => step(1)} aria-label="Próxima carta" className={arrow}>
            <ChevronRight className="size-5" />
          </button>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-sm font-semibold text-zinc-200">
            {cost === 0 ? "De graça" : `Custa ${cost} de energia`} · {at + 1} de {order.length}
          </p>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="flex h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-xs font-bold ring-1 ring-white/20 transition hover:bg-white/20"
          >
            <X className="size-4" /> Fechar
          </button>
        </div>
      </div>
    </dialog>
  );
}
