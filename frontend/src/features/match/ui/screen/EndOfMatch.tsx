"use client";

import { useEffect, useState } from "react";
import { playerColor } from "@/features/characters";
import { cn } from "@/lib/utils";
import type { Board, Player } from "@/game/domain/types";
import type { MatchStats } from "@/game/domain/stats/matchStats";
import { ChampionScreen } from "../hud/ChampionScreen";
import { END_BUTTONS } from "../hud/endButtons";
import { LeaveMatch } from "../hud/LeaveMatch";
import { EndGamePanel } from "../hud/EndGamePanel";

/** The winner's banner and the camera on them get the stage for a moment first. */
const PODIUM_AFTER_MS = 2600;

interface EndOfMatchProps {
  board: Board;
  stats: MatchStats;
  players: readonly Player[];
  winnerId: string;
  /** The podium covers the board (or no longer does), so the board can stop drawing. */
  onCover: (covered: boolean) => void;
  onRestart?: () => void;
  onReplay?: () => void;
  /** Leaves the room first (online); without it the way out just goes to the menu. */
  onLeave?: () => void;
}

/** After a win: the board a moment longer, the podium, then the awards and numbers over it when asked. */
export function EndOfMatch({
  board,
  stats,
  players,
  winnerId,
  onCover,
  onRestart,
  onReplay,
  onLeave,
}: EndOfMatchProps) {
  const [stage, setStage] = useState<"win" | "podium" | "stats" | "board">("win");
  useEffect(() => {
    const timer = window.setTimeout(() => setStage("podium"), PODIUM_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);
  const covered = stage === "podium" || stage === "stats";
  useEffect(() => {
    if (!covered) return;
    onCover(true);
    return () => onCover(false);
  }, [covered, onCover]);

  if (stage === "win") return null;
  if (stage === "board") {
    return (
      // Clear of the online room's own button at the very bottom.
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex flex-wrap justify-center gap-2 px-4">
        <button
          type="button"
          onClick={() => setStage("podium")}
          className={cn(END_BUTTONS.secondary, "pointer-events-auto")}
        >
          Voltar ao pódio
        </button>
        {onRestart && (
          <button type="button" onClick={onRestart} className={cn(END_BUTTONS.primary, "pointer-events-auto")}>
            Jogar de novo
          </button>
        )}
        <div className="pointer-events-auto">
          <LeaveMatch onLeave={onLeave} />
        </div>
      </div>
    );
  }
  return (
    <>
      <ChampionScreen
        board={board}
        players={players}
        winnerId={winnerId}
        onStats={() => setStage("stats")}
        onBoard={() => setStage("board")}
        onReplay={onReplay}
        onRestart={onRestart}
        onLeave={onLeave}
      />
      {stage === "stats" && (
        <EndGamePanel
          stats={stats}
          players={players}
          winnerId={winnerId}
          colorOf={playerColor}
          delayMs={0}
          closeLabel="Voltar ao pódio"
          onClose={() => setStage("podium")}
          onRestart={onRestart}
          onReplay={onReplay}
        />
      )}
    </>
  );
}
