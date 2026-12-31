"use client";

import { ArrowUp, ChevronLeft, ChevronRight, Lightbulb, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CARD_CATALOG, cardCost, type CardId, type Rarity } from "@/game/domain/cards/catalog";
import { CardView } from "@/features/match/ui/cards/CardView";
import { cardText, RARITY_LABEL } from "@/features/match/ui/cards/cardText";
import { MenuPage } from "@/features/shared/ui/MenuShell";
import { cn } from "@/lib/utils";
import { cardGroups, filterGroups, fuses } from "./cardCollection";
import { CARD_TIPS } from "./cardTips";
import { CardSearch } from "./CardSearch";
import { LockedCard } from "./LockedCard";
import { cardLockedUntil, useLevel } from "@/features/unlocks/unlocks";

const RARITIES = Object.keys(RARITY_LABEL) as Rarity[];

/** Every card in the game, by whose deck it's in; one opens up large, with its details and tips. */
export function CardsScreen() {
  const groups = useMemo(() => cardGroups(), []);
  const level = useLevel();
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
          <CardSearch groups={groups} search={search} onSearch={setSearch} deck={group} onDeck={setGroup} />
          <div role="group" aria-label="Raridade" className="flex flex-wrap gap-1.5">
            <Chip active={rarity === null} onClick={() => setRarity(null)}>
              Todas
            </Chip>
            {RARITIES.map((id) => (
              <Chip key={id} active={rarity === id} onClick={() => setRarity(id)}>
                {RARITY_LABEL[id]}
              </Chip>
            ))}
          </div>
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
                  aria-label={openLabel(card.id, cardLockedUntil(card.id, level))}
                  className="group block w-full rounded-xl text-left transition duration-200 hover:-translate-y-1.5 focus-visible:outline-2 focus-visible:outline-amber-300"
                >
                  <LockedCard opensAt={cardLockedUntil(card.id, level)}>
                    <CardView cardId={card.id} />
                  </LockedCard>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <BackToTop />
      {openId && (
        <CardCloseUp
          cardId={openId}
          deck={shown.find(({ cards }) => cards.some(({ id }) => id === openId))?.title ?? ""}
          level={level}
          order={order.map(({ id }) => id)}
          onOpen={setOpenId}
        />
      )}
    </MenuPage>
  );
}

const openLabel = (cardId: CardId, opensAt: number | null) =>
  `Ver ${cardText(cardId).name}${opensAt === null ? "" : `, bloqueada até o nível ${opensAt}`}`;

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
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
      {children}
    </button>
  );
}

/** Shows up once the page has scrolled away from its filters. */
function BackToTop() {
  const [away, setAway] = useState(false);
  useEffect(() => {
    const look = () => setAway(window.scrollY > window.innerHeight * 0.8);
    look();
    window.addEventListener("scroll", look, { passive: true });
    return () => window.removeEventListener("scroll", look);
  }, []);
  if (!away) return null;
  return (
    <button
      type="button"
      onClick={() => {
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
      }}
      aria-label="Voltar ao topo"
      title="Voltar ao topo"
      className="animate-in fade-in zoom-in-75 fixed right-5 bottom-5 z-40 grid size-12 place-items-center rounded-full bg-amber-400 text-zinc-950 shadow-lg shadow-black/50 transition hover:bg-amber-300 sm:right-8 sm:bottom-8"
    >
      <span
        aria-hidden
        className="absolute inset-0 animate-ping rounded-full bg-amber-300/40 [animation-duration:2s] motion-reduce:hidden"
      />
      <ArrowUp className="relative size-5" strokeWidth={2.75} />
    </button>
  );
}

interface CardCloseUpProps {
  cardId: CardId;
  /** Whose deck it's in. */
  deck: string;
  /** The player's, which decides what is still locked. */
  level: number | null;
  /** The cards on the page as they're filtered: the arrows walk through them. */
  order: readonly CardId[];
  onOpen: (cardId: CardId | null) => void;
}

/** One card large beside its details, over the page; a native dialog, so it traps focus and Esc closes it. */
function CardCloseUp({ cardId, deck, level, order, onOpen }: CardCloseUpProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const at = order.indexOf(cardId);
  const step = (by: number) => {
    const next = order[(at + by + order.length) % order.length];
    if (next) onOpen(next);
  };
  const arrow =
    "grid size-11 shrink-0 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/20 transition duration-150 hover:scale-110 hover:bg-amber-300 hover:text-zinc-950 hover:ring-amber-200 focus-visible:outline-2 focus-visible:outline-amber-300";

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
          <div
            key={cardId}
            className="animate-in zoom-in-95 fade-in flex flex-col items-center gap-6 duration-200 lg:flex-row lg:items-stretch"
          >
            <div className="w-44 shrink-0 [zoom:1.25] sm:[zoom:1.8]">
              <LockedCard opensAt={cardLockedUntil(cardId, level)}>
                <CardView cardId={cardId} expanded />
              </LockedCard>
            </div>
            <CardDetails cardId={cardId} deck={deck} level={level} />
          </div>
          <button type="button" onClick={() => step(1)} aria-label="Próxima carta" className={arrow}>
            <ChevronRight className="size-5" />
          </button>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-sm font-semibold text-zinc-200">
            {at + 1} de {order.length}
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

/** What the card is, its whole text at reading size and how to play it well. */
function CardDetails({ cardId, deck, level }: { cardId: CardId; deck: string; level: number | null }) {
  const { rarity, relic, infernal, unlockLevel, exclusive, targetsOpponent, targetsAlly, needsAlly } =
    CARD_CATALOG[cardId];
  const cost = cardCost(cardId);
  const facts = [
    ["Custo", cost === 0 ? "De graça" : `${cost} de energia`],
    ["Raridade", RARITY_LABEL[rarity]],
    ["Baralho", deck],
    [
      "Alvo",
      targetsOpponent ? "Um oponente" : targetsAlly ? "Um aliado" : needsAlly ? "O time todo" : "Sem mirar em ninguém",
    ],
    [
      "Como conseguir",
      infernal
        ? "Só em uma casa do Inferno"
        : relic
          ? "Só nas casas do Céu"
          : unlockLevel
            ? `Nível ${unlockLevel} do Organizador${level === null ? "" : ` (você está no ${level})`}`
            : exclusive
              ? "Só com este personagem"
              : targetsAlly || needsAlly
                ? "Só em partidas de time"
                : "Qualquer personagem",
    ],
  ];
  const fused = fuses(cardId) ? cardText(cardId, true) : null;
  return (
    <section
      aria-label="Detalhes da carta"
      className="flex w-[min(22rem,68vw)] flex-col gap-5 rounded-2xl bg-[#100d22] p-6 text-left ring-1 ring-white/15 lg:w-96"
    >
      <h2 className="text-xl leading-tight font-black">{cardText(cardId).name}</h2>
      <p className="text-[15px] leading-relaxed text-zinc-100">{cardText(cardId).description}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        {facts.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-zinc-400">{label}</dt>
            <dd className="font-semibold text-zinc-100">{value}</dd>
          </div>
        ))}
      </dl>
      {fused && (
        <div className="rounded-xl bg-amber-300/10 p-3 text-sm ring-1 ring-amber-300/30">
          <p className="font-bold text-amber-200">3 iguais viram {fused.name}</p>
          <p className="mt-1 leading-relaxed text-zinc-200">{fused.description}</p>
        </div>
      )}
      <div>
        <h3 className="flex items-center gap-2 text-sm font-bold text-amber-200">
          <Lightbulb className="size-4" aria-hidden /> Dicas de uso
        </h3>
        <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed text-zinc-200">
          {CARD_TIPS[cardId].map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
