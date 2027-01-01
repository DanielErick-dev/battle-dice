import { Shirt } from "lucide-react";
import { CHARACTERS, type CharacterId } from "@/features/characters";
import type { Look } from "@/features/characters/looks";

/** At the end of a match: the outfits it has just opened. */
export function OpenedLooks({ opened }: { opened: readonly { character: CharacterId; look: Look }[] }) {
  if (opened.length === 0) return null;
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex flex-col items-center gap-2 px-4"
    >
      {opened.map(({ character, look }) => (
        <p
          key={`${character}:${look.id}`}
          className="animate-in fade-in slide-in-from-bottom-4 flex items-center gap-3 rounded-2xl bg-[#0d0b1e]/95 px-4 py-3 text-sm font-bold text-white shadow-2xl ring-1 ring-amber-300/60 duration-700"
        >
          <Shirt className="size-5" style={{ color: look.swatch[1] }} />
          <span>
            Traje aberto: <span className="text-amber-200">{look.name}</span>, {CHARACTERS[character].name}
          </span>
        </p>
      ))}
    </div>
  );
}
