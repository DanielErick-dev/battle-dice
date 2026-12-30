import type { Player, PlayerId } from "@/game/domain/types";
import { playerColor } from "@/features/characters";
import { cn } from "@/lib/utils";

interface HandTabsProps {
  /** The teammates playing on this screen. */
  players: readonly Player[];
  shownId: PlayerId | null;
  onShow: (id: PlayerId) => void;
}

/** Whose hand the column shows, for teammates on one screen. */
export function HandTabs({ players, shownId, onShow }: HandTabsProps) {
  if (players.length < 2) return null;
  return (
    <div role="group" aria-label="De quem é a mão" className="mb-2 flex justify-end gap-1.5">
      {players.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === shownId}
          onClick={() => onShow(id)}
          className={cn(
            "hud-panel max-w-32 truncate border-b-2 px-3 py-1.5 text-xs font-bold transition",
            id === shownId ? "text-white" : "text-zinc-400 hover:text-white",
          )}
          style={{ borderBottomColor: id === shownId ? playerColor(id) : "transparent" }}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
