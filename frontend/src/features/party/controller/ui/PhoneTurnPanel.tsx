import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { MatchView } from "@/features/match/model/matchView";
import { DiceFace } from "@/features/match/ui/hud/DiceFace";
import { PHONE, PHONE_PANEL } from "./phoneStyles";

interface TurnPanelProps {
  view: MatchView;
  /** Nobody else to wait on and the match still on. */
  myMove: boolean;
  canRoll: boolean;
  waitingName: string | null;
  /** Who won, in words, once somebody has. */
  victory: string | null;
  onRoll: () => void;
}

/** The big button: roll on your turn, a calm note on someone else's, the winner at the end. */
export function TurnPanel({ view, myMove, canRoll, waitingName, victory, onRoll }: TurnPanelProps) {
  const roll = view.lastRoll;
  return (
    <section aria-label="Dado" className={cn(PHONE_PANEL, "flex items-center gap-4 p-4")}>
      {/* A boosted or doubled roll goes past a die's six faces: the total as a number then. */}
      {roll && !view.isRolling && roll.total > 6 ? (
        <span className="grid size-20 shrink-0 place-items-center rounded-2xl bg-white/20 text-4xl font-black text-orange-300">
          {roll.total}
        </span>
      ) : (
        <DiceFace value={roll?.total ?? null} rolling={view.isRolling} />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {victory !== null ? (
          <p className="text-center text-lg font-black text-amber-200">🏆 {victory}</p>
        ) : myMove ? (
          <>
            <p className="text-xs font-black tracking-widest text-orange-300 uppercase">Sua vez!</p>
            <button type="button" onClick={onRoll} disabled={!canRoll} className={PHONE.primary}>
              {view.isAnimating ? "Aguarde…" : "Rolar dado"}
            </button>
          </>
        ) : (
          <p className="grid h-14 place-items-center rounded-2xl bg-white/[0.12] px-2 text-center text-base font-bold text-zinc-100 ring-1 ring-white/25">
            Vez de {waitingName ?? "…"}…
          </p>
        )}
      </div>
    </section>
  );
}

/** A short buzz when the phone's moment to act begins (turn start, or a prompt waiting on it). */
export function useTurnBuzz(active: boolean, key: string): void {
  const buzzed = useRef<string | null>(null);
  useEffect(() => {
    if (!active || buzzed.current === key) return;
    buzzed.current = key;
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate([60, 40, 60]);
  }, [active, key]);
}
