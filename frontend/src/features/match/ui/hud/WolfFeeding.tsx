import { refusesFood } from "@/game/domain/characters/morwen/beasts";
import { WOLF_ROUNDS, wolfFood, wolvesAfter } from "@/game/domain/characters/morwen/wolf";
import type { Beast } from "@/game/domain/characters/morwen/types";
import type { Player } from "@/game/domain/types";
import { feedLabel, WOLF_TEXT } from "../morwenText";

interface WolfFeedingProps {
  player: Player;
  players: readonly Player[];
  beasts: readonly Beast[];
  canAct: boolean;
  onFeed: (beastId: string) => void;
}

/** Each wolf after the player: before rolling, energy keeps it quiet for the round. */
export function WolfFeeding({ player, players, beasts, canAct, onFeed }: WolfFeedingProps) {
  return wolvesAfter(beasts, player.id).map((wolf) => {
    const refuses = refusesFood(players, wolf);
    const poor = player.energy < wolfFood(wolf);
    const round = (wolf.rounds[player.id] ?? 0) + 1;
    return (
      <div key={wolf.id} className="flex flex-col gap-1 rounded-lg bg-red-950/70 px-2 py-1.5 ring-1 ring-red-400/50">
        <p className="text-[10px] font-bold text-red-100">
          🐺 {WOLF_TEXT[wolf.form]} atrás de você
          {wolf.form === "grown" && ` · ${Math.min(round, WOLF_ROUNDS)}ª de ${WOLF_ROUNDS} rodadas`}
        </p>
        {wolf.fed ? (
          <p className="text-[10px] font-semibold text-pink-200">💗 De barriga cheia nesta rodada</p>
        ) : (
          <button
            type="button"
            onClick={() => onFeed(wolf.id)}
            disabled={!canAct || refuses || poor}
            title={
              refuses
                ? "Sob a Lua Carmesim ele recusa comida"
                : poor
                  ? "Energia insuficiente"
                  : "Alimentado, ele não morde no fim deste turno"
            }
            className="min-h-8 rounded-md bg-red-600 px-2 py-1 text-[10px] font-black tracking-wide text-white uppercase transition hover:bg-red-500 disabled:opacity-40"
          >
            {refuses ? "Recusa comida" : feedLabel(wolf)}
          </button>
        )}
      </div>
    );
  });
}
