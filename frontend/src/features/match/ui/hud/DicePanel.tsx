import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RollView } from "../../model/matchView";
import { DiceFace } from "./DiceFace";
import { keptDieIndex } from "./keptDie";

const ACTION_BUTTON =
  "h-12 w-full rounded-xl text-base font-black tracking-wider text-white uppercase shadow-lg transition-all active:scale-95 disabled:opacity-50";

interface DicePanelProps {
  activePlayerName: string;
  /** A pinned seat waiting on someone else (their turn or their prompt): the roll gives way to a calm note. */
  waitingName: string | null;
  /** Last revealed roll; null before the first. */
  lastRoll: RollView | null;
  isRolling: boolean;
  isAnimating: boolean;
  isFinished: boolean;
  onRoll: () => void;
  /** Null when someone else decides whether to play again. */
  onRestart: (() => void) | null;
}

export function DicePanel({
  activePlayerName,
  waitingName,
  lastRoll,
  isRolling,
  isAnimating,
  isFinished,
  onRoll,
  onRestart,
}: DicePanelProps) {
  const canRoll = !isFinished && waitingName === null && !isAnimating;
  useRollKey(canRoll, onRoll);
  const kept = lastRoll ? keptDieIndex(lastRoll.dice, lastRoll.best) : -1;
  return (
    <section className="hud-panel flex w-full max-w-sm items-center gap-5 p-4">
      <div className="flex items-center gap-2">
        {isRolling ||
        !lastRoll ||
        (lastRoll.dice.length === 1 && lastRoll.bonus === 0 && lastRoll.multiplier === 1 && !lastRoll.halved) ? (
          <DiceFace value={lastRoll?.dice[0] ?? null} rolling={isRolling} />
        ) : (
          <>
            {lastRoll.dice.map((value, index) => (
              <DiceFace
                key={index}
                value={value}
                rolling={false}
                compact
                // Oracle Eye: the discarded die fades out.
                className={cn(kept >= 0 && index !== kept && "opacity-35")}
              />
            ))}
            {lastRoll.bonus > 0 && <span className="text-lg font-black text-emerald-300">+{lastRoll.bonus}</span>}
            {lastRoll.multiplier > 1 && (
              <span className="text-lg font-black text-yellow-300" title="Fúria Adormecida">
                ×{lastRoll.multiplier}
              </span>
            )}
            {lastRoll.halved && (
              <span className="text-lg font-black text-red-400" title="Pegando fogo: metade, arredondando para baixo">
                ÷2
              </span>
            )}
            <span
              className="text-2xl font-black text-orange-400"
              title={lastRoll.best ? "Vale o maior dado" : undefined}
            >
              ={lastRoll.total}
            </span>
          </>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2">
        {/* Keyed by who plays: the new name slides in on a turn change instead of swapping in place. */}
        <p
          key={isFinished ? "fim" : activePlayerName}
          className="animate-in fade-in slide-in-from-bottom-1 text-xs font-bold tracking-widest text-zinc-400 uppercase duration-300"
        >
          {isFinished ? "Fim de jogo" : waitingName !== null ? "Aguarde" : `Vez de ${activePlayerName}`}
        </p>

        {isFinished ? (
          onRestart && (
            <Button
              onClick={onRestart}
              disabled={isAnimating}
              className={cn(ACTION_BUTTON, "bg-emerald-500 hover:bg-emerald-400")}
            >
              Jogar novamente
            </Button>
          )
        ) : waitingName !== null ? (
          <p className="grid h-12 w-full place-items-center rounded-xl bg-white/5 text-sm font-bold tracking-wide text-zinc-300 ring-1 ring-white/10">
            Vez de {waitingName}…
          </p>
        ) : (
          <Button
            onClick={onRoll}
            disabled={isAnimating}
            title="Espaço"
            className={cn(ACTION_BUTTON, "bg-orange-700 hover:bg-orange-600")}
          >
            {isAnimating ? "Movendo…" : "Rolar dado"}
          </Button>
        )}
      </div>
    </section>
  );
}

/** Space rolls too, unless a dialog is open or a field or button has the keyboard (a focused button answers Space itself). */
function useRollKey(enabled: boolean, roll: () => void): void {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat) return;
      if (document.querySelector("dialog[open]")) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, button, [contenteditable='true']")) return;
      event.preventDefault();
      roll();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, roll]);
}
