"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { characterFor, playerColor } from "@/features/characters";
import { preferences, usePreference } from "@/features/settings/preferences";
import { characterIdFor } from "@/features/characters";
import { lookOf } from "@/features/characters/looks";
import { isFallen } from "@/game/domain/characters/seraphiel/seraph";
import { teamLook, winnerNames } from "@/features/shared/teams";
import { standingsOf } from "@/game/domain/stats/standings";
import type { Board, Player } from "@/game/domain/types";
import { END_BUTTONS } from "./endButtons";
import { LeaveMatch } from "./LeaveMatch";

// WebGL only exists in the browser.
const PodiumScene = dynamic(() => import("../../scene/podium/PodiumScene"), { ssr: false });

interface ChampionScreenProps {
  /** The path as it stands at the end, rifts included. */
  board: Board;
  players: readonly Player[];
  winnerId: string;
  onStats: () => void;
  onBoard: () => void;
  onReplay?: () => void;
  onRestart?: () => void;
  onLeave?: () => void;
}

/** The champion in front with everyone else behind, over the whole screen. */
export function ChampionScreen({
  board,
  players,
  winnerId,
  onStats,
  onBoard,
  onReplay,
  onRestart,
  onLeave,
}: ChampionScreenProps) {
  const quality = usePreference(preferences.effectsQuality);
  // As the match ended: a restart moves everyone back to the start while this is still on screen.
  const [final] = useState({ board, players });
  const podium = useMemo(
    () =>
      standingsOf(final.board, final.players, winnerId).flatMap(({ playerId, place }) => {
        const player = final.players.find(({ id }) => id === playerId);
        const who = characterIdFor(playerId);
        return player
          ? [
              {
                id: playerId,
                name: player.name,
                place,
                color: playerColor(playerId),
                character: characterFor(playerId),
                fallen: isFallen(player),
                look: who && lookOf(who, player.look, isFallen(player)),
              },
            ]
          : [];
      }),
    [final, winnerId],
  );
  const champion = podium[0];
  const team = teamLook(final.players.find(({ id }) => id === winnerId)?.team);
  if (!champion) return null;

  return (
    <section
      aria-label="Campeão da partida"
      className="animate-in fade-in pointer-events-auto fixed inset-0 z-40 overflow-hidden bg-[#07080d] duration-700"
    >
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 60% 55% at 50% 45%, color-mix(in srgb, ${champion.color} 38%, transparent), transparent 75%)`,
        }}
      />
      <div className="absolute inset-0">
        <PodiumScene players={podium} quality={quality} />
      </div>
      <header className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent px-4 pt-14 pb-10 text-center">
        <p className="text-sm font-black tracking-[0.5em] text-amber-200 uppercase">{team ? "Campeões" : "Campeão"}</p>
        <h2
          className="mt-1 text-4xl font-black tracking-wider text-balance uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] sm:text-6xl"
          style={{ color: team?.color ?? champion.color }}
        >
          {team?.name ?? champion.name}
        </h2>
        {team && <p className="mt-2 text-lg font-bold text-white">{winnerNames(final.players, winnerId)}</p>}
      </header>
      {/* Clear of the online room's own button at the very bottom. */}
      <footer className="absolute inset-x-0 bottom-0 flex flex-wrap justify-center gap-2 bg-gradient-to-t from-black/80 to-transparent px-4 pt-10 pb-20">
        <button type="button" onClick={onBoard} className={END_BUTTONS.secondary}>
          Ver o tabuleiro
        </button>
        {onReplay && (
          <button type="button" onClick={onReplay} className={END_BUTTONS.secondary}>
            Assistir replay
          </button>
        )}
        <button type="button" onClick={onStats} className={END_BUTTONS.secondary}>
          Prêmios e números
        </button>
        {onRestart && (
          <button type="button" onClick={onRestart} className={END_BUTTONS.primary}>
            Jogar de novo
          </button>
        )}
        <LeaveMatch onLeave={onLeave} />
      </footer>
    </section>
  );
}
