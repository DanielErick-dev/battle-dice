import { Search, X } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { decksNamed, type CardGroup } from "./cardCollection";

interface CardSearchProps {
  groups: readonly CardGroup[];
  search: string;
  onSearch: (text: string) => void;
  /** The deck being shown alone, by its group's id. */
  deck: string | null;
  onDeck: (deck: string | null) => void;
}

/** One field for a card's name or effect and for whose deck it's in: typing "za" offers Zarek. */
export function CardSearch({ groups, search, onSearch, deck, onDeck }: CardSearchProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [marked, setMarked] = useState(0);
  const chosen = groups.find(({ id }) => id === deck);
  const offered = decksNamed(groups, search).filter(({ id }) => id !== deck);
  const showing = open && offered.length > 0;
  const at = Math.min(marked, offered.length - 1);

  const pick = (id: string) => {
    onDeck(id);
    onSearch("");
    setOpen(false);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Backspace" && search === "" && chosen) onDeck(null);
    if (event.key === "Escape" && showing) {
      event.preventDefault();
      setOpen(false);
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      if (showing) setMarked((at + (event.key === "ArrowDown" ? 1 : offered.length - 1)) % offered.length);
    }
    const named = offered[at];
    if (event.key === "Enter" && showing && search !== "" && named) pick(named.id);
  };

  return (
    <div
      className="relative w-full sm:w-96"
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
    >
      <div className="flex min-h-11 w-full items-center gap-2 rounded-xl bg-white/[0.06] px-3 ring-1 ring-white/15 focus-within:ring-amber-300/70">
        <Search className="size-4 shrink-0 text-zinc-300" aria-hidden />
        {chosen && (
          <button
            type="button"
            onClick={() => onDeck(null)}
            aria-label={`Tirar o filtro ${chosen.title}`}
            className="flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-2.5 text-xs font-bold hover:bg-white/25"
          >
            <span aria-hidden className="size-2 rounded-full" style={{ background: chosen.color }} />
            <span className="max-w-32 truncate">{chosen.title}</span>
            <X className="size-3.5" aria-hidden />
          </button>
        )}
        <input
          type="text"
          role="combobox"
          aria-expanded={showing}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showing ? `${listId}-${at}` : undefined}
          aria-label="Buscar cartas ou personagem"
          autoComplete="off"
          value={search}
          placeholder={chosen ? "Buscar neste baralho" : "Personagem, carta ou efeito"}
          onChange={(event) => {
            onSearch(event.target.value);
            setMarked(0);
            setOpen(true);
          }}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-400"
        />
        {search !== "" && (
          <button
            type="button"
            onClick={() => onSearch("")}
            aria-label="Apagar a busca"
            className="grid size-6 shrink-0 place-items-center rounded-full text-zinc-300 hover:bg-white/15 hover:text-white"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      <ul
        id={listId}
        role="listbox"
        aria-label="Baralhos"
        hidden={!showing}
        className="hud-scroll absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto rounded-xl bg-[#15112b] p-1.5 shadow-2xl shadow-black/60 ring-1 ring-white/15"
      >
        {offered.map(({ id, title, color, cards }, index) => (
          <li
            key={id}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === at}
            // Pressing would take the focus from the field, closing the list before the click lands.
            onPointerDown={(event) => event.preventDefault()}
            onPointerEnter={() => setMarked(index)}
            onClick={() => pick(id)}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold",
              index === at ? "bg-white/15 text-white" : "text-zinc-200",
            )}
          >
            <span aria-hidden className="size-2.5 rounded-full" style={{ background: color }} />
            <span className="flex-1 truncate">{title}</span>
            <span className="text-xs font-semibold text-zinc-400">{cards.length}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
