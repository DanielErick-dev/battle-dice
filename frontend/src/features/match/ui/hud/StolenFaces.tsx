import { STOLEN_SLOTS } from "@/game/domain/characters/warden/faceTheft";
import { isUnseen } from "@/game/domain/characters/warden/shadow";
import { ABILITY_TEXT } from "@/features/shared/text/abilityText";
import type { Player } from "@/game/domain/types";
import { cn } from "@/lib/utils";

interface StolenFacesProps {
  player: Player;
  /** It's the player's moment to act. */
  canAct: boolean;
  onUse: (slot: number, fuse: boolean) => void;
}

/** The Shadow Warden's stolen abilities (a pair can be fused), and while unseen, where only he knows he is. */
export function StolenFaces({ player, canAct, onUse }: StolenFacesProps) {
  if (player.ability !== "faceTheft") return null;
  const { stolen, stoleThisTurn, mirrored } = player.warden;
  const spent = stoleThisTurn && !mirrored;
  const pair = stolen.length === 2 && stolen[0] === stolen[1];
  const button = "rounded-md px-1.5 py-0.5 text-[9px] font-bold text-white transition disabled:opacity-40";
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-violet-950/40 px-2 py-1 ring-1 ring-violet-400/25">
      <div className="flex items-center gap-1.5">
        <span className="text-[9px] font-black tracking-widest text-violet-200 uppercase">
          Faces {stolen.length}/{STOLEN_SLOTS}
        </span>
        {isUnseen(player) && (
          <span className="rounded bg-slate-800 px-1 text-[9px] font-bold text-slate-200">
            Invisível · casa {player.position}
            {player.warden.clone !== null ? ` · clone na ${player.warden.clone}` : ""}
          </span>
        )}
        {mirrored && <span className="rounded bg-violet-700 px-1 text-[9px] font-bold text-white">Espelho</span>}
      </div>
      <ul className="flex flex-wrap gap-1">
        {Array.from({ length: STOLEN_SLOTS }, (_, slot) => {
          const ability = stolen[slot];
          return (
            <li key={slot}>
              {ability ? (
                <button
                  type="button"
                  disabled={!canAct || spent}
                  onClick={() => onUse(slot, false)}
                  title={ABILITY_TEXT[ability].description}
                  className={cn(button, "max-w-32 truncate bg-violet-600/80 hover:bg-violet-500")}
                >
                  {ABILITY_TEXT[ability].name}
                </button>
              ) : (
                <span className="block h-4 w-8 rounded-md border border-dashed border-violet-300/30" />
              )}
            </li>
          );
        })}
        {pair && (
          <li>
            <button
              type="button"
              disabled={!canAct || spent}
              onClick={() => onUse(0, true)}
              title="Dispara as duas de uma vez"
              className={cn(button, "bg-fuchsia-600 hover:bg-fuchsia-500")}
            >
              Fundir
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}
