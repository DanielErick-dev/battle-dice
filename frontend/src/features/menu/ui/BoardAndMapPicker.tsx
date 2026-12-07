import { BOARD_PRESETS } from "@/features/shared/presets/boards";
import { MAP_PRESETS } from "@/features/shared/presets/maps";
import { preferences } from "@/features/settings/preferences";
import { cn } from "@/lib/utils";

/** The mode (board) and the map radio groups of the match setup; picks are saved as preferences. */
export function BoardAndMapPicker({ boardId, mapId }: { boardId: string; mapId: string }) {
  return (
    <>
      <section aria-labelledby="mode-title" className="flex flex-col gap-3 xl:col-start-2">
        <h2 id="mode-title" className="text-xs font-bold tracking-[0.3em] text-zinc-400 uppercase">
          Modo
        </h2>
        <div role="radiogroup" aria-labelledby="mode-title" className="grid gap-3 sm:grid-cols-2">
          {BOARD_PRESETS.map((preset) => {
            const selected = preset.id === boardId;
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => preferences.board.set(preset.id)}
                className={cn(
                  "flex flex-col gap-1 rounded-2xl p-4 text-left ring-1 transition",
                  selected
                    ? "bg-orange-500/15 ring-orange-500/70"
                    : "bg-white/[0.04] ring-white/10 hover:bg-white/[0.08]",
                )}
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-lg font-black tracking-wide uppercase">{preset.name}</span>
                  <span className="font-mono text-xs text-zinc-400">{preset.definition.size} casas</span>
                </span>
                <span className="text-sm text-zinc-300">{preset.description}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="map-title" className="flex flex-col gap-3 xl:col-start-2">
        <h2 id="map-title" className="text-xs font-bold tracking-[0.3em] text-zinc-400 uppercase">
          Mapa
        </h2>
        <div role="radiogroup" aria-labelledby="map-title" className="grid gap-3 sm:grid-cols-3">
          {MAP_PRESETS.map((preset) => {
            const selected = preset.id === mapId;
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => preferences.map.set(preset.id)}
                className={cn(
                  "flex flex-col gap-1 rounded-2xl p-4 text-left ring-1 transition",
                  selected
                    ? "bg-orange-500/15 ring-orange-500/70"
                    : "bg-white/[0.04] ring-white/10 hover:bg-white/[0.08]",
                )}
              >
                <span className="text-base font-black tracking-wide uppercase">{preset.name}</span>
                <span className="text-sm text-zinc-300">{preset.description}</span>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
