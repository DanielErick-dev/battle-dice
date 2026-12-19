import { Lock, Sparkles } from "lucide-react";
import { CHARACTER_IDS, CHARACTERS, type CharacterId } from "@/features/characters";
import { ABILITY_TEXT } from "@/features/shared/text/abilityText";
import { cn } from "@/lib/utils";
import { lockedUntil, useLevel } from "@/features/unlocks/unlocks";
import { ColorDot } from "./SetupControls";

/** Playable characters first; the ones being remade follow, locked. */
const PICKER_ORDER = [...CHARACTER_IDS].sort((a, b) => Number(CHARACTERS[b].playable) - Number(CHARACTERS[a].playable));

/** Every character as a radio card with its ability; locked ones can't be picked. */
export function CharacterGrid({
  characterId,
  onPick,
}: {
  characterId: CharacterId;
  onPick: (id: CharacterId) => void;
}) {
  const level = useLevel();
  return (
    <div role="radiogroup" aria-labelledby="character-title" className="grid gap-3 sm:grid-cols-2 xl:col-start-2">
      {PICKER_ORDER.map((id) => {
        const character = CHARACTERS[id];
        const ability = ABILITY_TEXT[character.ability];
        const selected = id === characterId;
        const opensAt = lockedUntil(id, level);
        const locked = !character.playable || opensAt !== null;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={locked}
            title={
              opensAt !== null
                ? `Abre no nível ${opensAt} do Organizador (agora: ${level})`
                : locked
                  ? "Em breve: personagem sendo refeito"
                  : undefined
            }
            onClick={() => onPick(id)}
            className={cn(
              "flex flex-col gap-1 rounded-2xl p-4 text-left ring-1 transition",
              selected ? "bg-white/10 ring-2 ring-amber-300/80" : "bg-white/[0.04] ring-white/10 hover:bg-white/[0.08]",
              locked && "cursor-not-allowed opacity-40 grayscale hover:bg-white/[0.04]",
            )}
          >
            <span className="flex items-center gap-2">
              <ColorDot color={character.color} />
              <span className="text-base font-black tracking-wider uppercase">{character.name}</span>
              {locked && (
                <span className="ml-auto flex items-center gap-1 text-[10px] font-bold tracking-widest text-zinc-300 uppercase">
                  <Lock className="size-3" /> {opensAt === null ? "Em breve" : `Nível ${opensAt}`}
                </span>
              )}
            </span>
            <span className="text-xs text-zinc-400">{character.epithet}</span>
            <span className="mt-1 flex items-center gap-1.5 text-xs font-bold tracking-wider text-violet-300 uppercase">
              <Sparkles className="size-3.5" />
              {ability.name}
            </span>
            <span className="text-xs text-zinc-300">{ability.description}</span>
          </button>
        );
      })}
    </div>
  );
}
