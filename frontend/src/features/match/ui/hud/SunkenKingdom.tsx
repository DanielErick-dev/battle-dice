import { isSubmerged, SUBMERGED_AT } from "@/game/domain/characters/auric/tide";
import type { Player, TileId } from "@/game/domain/types";

interface SunkenKingdomProps {
  player: Player;
  floodedTiles: readonly TileId[];
  /** It's the player's moment to act. */
  canAct: boolean;
  onFlood: () => void;
}

/** Auric's water on the board, and once the Sunken Kingdom has risen, his tile flooded at will (then recharging). */
export function SunkenKingdom({ player, floodedTiles, canAct, onFlood }: SunkenKingdomProps) {
  if (player.ability !== "abyssalDominion") return null;
  const risen = isSubmerged({ floodedTiles });
  return (
    <div className="flex items-center gap-1.5 rounded-lg bg-cyan-950/40 px-2 py-1 ring-1 ring-cyan-400/25">
      <span className="text-[9px] font-black tracking-widest text-cyan-200 uppercase">
        {risen ? "Reino Submerso" : `Água ${floodedTiles.length}/${SUBMERGED_AT}`}
      </span>
      {player.auric.leviathan !== null && (
        <span className="rounded bg-teal-800 px-1 text-[9px] font-bold text-teal-100">
          Leviatã em {player.auric.leviathan}
        </span>
      )}
      {risen && (
        <button
          type="button"
          disabled={!canAct || player.auric.floodRecharge > 0}
          onClick={onFlood}
          className="rounded-md bg-cyan-600 px-1.5 py-0.5 text-[9px] font-bold text-white transition hover:bg-cyan-500 disabled:opacity-40"
        >
          {player.auric.floodRecharge > 0 ? `Alagar em ${player.auric.floodRecharge}` : "Alagar casa"}
        </button>
      )}
    </div>
  );
}
