"use client";

import { useState } from "react";
import { CLAUSES } from "@/game/domain/characters/scribe/prophecy";
import type { Clause } from "@/game/domain/characters/scribe/types";
import { cn } from "@/lib/utils";
import { CLAUSE_TEXT } from "../clauseText";

interface ClausePickerProps {
  title: string;
  subtitle: string;
  count: number;
  /** Already on the prophecy (a Tampered Clause adds to it): shown, not pickable. */
  taken?: readonly Clause[];
  onPick: (clauses: Clause[]) => void;
  onCancel: () => void;
}

/** The Flesh Scribe picks a prophecy's secret clauses from the ten. */
export function ClausePicker({ title, subtitle, count, taken = [], onPick, onCancel }: ClausePickerProps) {
  const [picked, setPicked] = useState<Clause[]>([]);
  const toggle = (clause: Clause) =>
    setPicked((current) =>
      current.includes(clause)
        ? current.filter((held) => held !== clause)
        : current.length < count
          ? [...current, clause]
          : current,
    );
  return (
    <div className="animate-in fade-in pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 duration-200">
      <div className="hud-panel animate-in zoom-in-95 flex w-full max-w-lg flex-col gap-3 p-4 duration-200">
        <div>
          <h2 className="text-lg font-black tracking-wide text-rose-300 uppercase">{title}</h2>
          <p className="text-xs text-zinc-300">{subtitle}</p>
        </div>
        <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {CLAUSES.map((clause) => {
            const on = picked.includes(clause);
            const already = taken.includes(clause);
            return (
              <li key={clause}>
                <button
                  type="button"
                  disabled={already}
                  onClick={() => toggle(clause)}
                  className={cn(
                    "flex w-full flex-col rounded-lg px-3 py-2 text-left ring-1 transition disabled:opacity-40",
                    on ? "bg-rose-700/70 ring-rose-300" : "bg-zinc-900/80 ring-white/10 hover:bg-zinc-800",
                  )}
                >
                  <span className="text-xs font-black text-white">{CLAUSE_TEXT[clause].name}</span>
                  <span className="text-[11px] text-zinc-300">{CLAUSE_TEXT[clause].rule}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-lg px-3 py-2 text-xs font-bold text-zinc-300">
            Cancelar
          </button>
          <button
            type="button"
            disabled={picked.length !== count}
            onClick={() => onPick(picked)}
            className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-black tracking-wider text-white uppercase disabled:opacity-40"
          >
            Escrever ({picked.length}/{count})
          </button>
        </div>
      </div>
    </div>
  );
}
