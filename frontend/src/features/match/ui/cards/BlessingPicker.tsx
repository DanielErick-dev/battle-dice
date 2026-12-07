"use client";

import { useState } from "react";
import { TIMED_BLESSINGS } from "@/game/domain/board/blessings";
import type { TimedBlessing } from "@/game/domain/types";
import { cn } from "@/lib/utils";
import { BLESSING_TEXT } from "../blessingText";

interface BlessingPickerProps {
  title: string;
  count: number;
  onPick: (blessings: TimedBlessing[]) => void;
  onCancel: () => void;
}

/** Seraph's Judgment: the heaven blessings picked to be given twice. */
export function BlessingPicker({ title, count, onPick, onCancel }: BlessingPickerProps) {
  const [picked, setPicked] = useState<TimedBlessing[]>([]);
  const toggle = (blessing: TimedBlessing) =>
    setPicked((current) =>
      current.includes(blessing)
        ? current.filter((held) => held !== blessing)
        : current.length < count
          ? [...current, blessing]
          : current,
    );
  return (
    <div className="animate-in fade-in pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 duration-200">
      <div className="hud-panel animate-in zoom-in-95 flex w-full max-w-md flex-col gap-3 p-4 duration-200">
        <div>
          <h2 className="text-lg font-black tracking-wide text-amber-200 uppercase">{title}</h2>
          <p className="text-xs text-zinc-300">Escolha {count} bênçãos do Céu: cada uma vem em dobro.</p>
        </div>
        <ul className="grid grid-cols-2 gap-1.5">
          {TIMED_BLESSINGS.map((blessing) => (
            <li key={blessing}>
              <button
                type="button"
                onClick={() => toggle(blessing)}
                className={cn(
                  "flex w-full flex-col rounded-lg px-3 py-2 text-left ring-1 transition",
                  picked.includes(blessing)
                    ? "bg-amber-600/70 ring-amber-200"
                    : "bg-zinc-900/80 ring-white/10 hover:bg-zinc-800",
                )}
              >
                <span className="text-xs font-black text-white">{BLESSING_TEXT[blessing].name}</span>
                <span className="text-[11px] text-zinc-300">{BLESSING_TEXT[blessing].effect}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-lg px-3 py-2 text-xs font-bold text-zinc-300">
            Cancelar
          </button>
          <button
            type="button"
            disabled={picked.length !== count}
            onClick={() => onPick(picked)}
            className="rounded-lg bg-amber-500 px-3 py-2 text-xs font-black tracking-wider text-black uppercase disabled:opacity-40"
          >
            Abençoar ({picked.length}/{count})
          </button>
        </div>
      </div>
    </div>
  );
}
