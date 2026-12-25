import type { CharacterId } from "@/features/characters";
import { emotesOf } from "../emotes";
import type { Emote } from "@/game/application/party";

interface EmoteBarProps {
  characterId: CharacterId;
  disabled: boolean;
  onEmote: (emote: Emote) => void;
}

/** The gestures your figure can make for the others at the camp. */
export function EmoteBar({ characterId, disabled, onEmote }: EmoteBarProps) {
  return (
    <div role="group" aria-label="Gestos" className="flex flex-wrap justify-center gap-2">
      {emotesOf(characterId).map(({ id, label }) => (
        <button
          key={id}
          type="button"
          disabled={disabled}
          onClick={() => onEmote(id)}
          className="rounded-full bg-white/[0.06] px-4 py-2 text-sm font-bold text-zinc-100 ring-1 ring-white/15 transition enabled:hover:bg-white/15"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
