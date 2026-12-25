"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { INK_MAX, PROPHECY_CLAUSES } from "@/game/domain/characters/scribe/prophecy";
import type { Clause } from "@/game/domain/characters/scribe/types";
import { rivalsOf } from "@/game/domain/core/teams";
import type { Player, PlayerId } from "@/game/domain/types";
import { cn } from "@/lib/utils";
import { ClausePicker } from "../cards/ClausePicker";

interface InkWellProps {
  player: Player;
  players: readonly Player[];
  /** It's the player's moment to act. */
  canAct: boolean;
  onWrite: (targetId: PlayerId, clauses: Clause[]) => void;
}

/** The Flesh Scribe's Ink Drops; full, the Blood Prophecy: whom it falls on, then its secret clauses. */
export function InkWell({ player, players, canAct, onWrite }: InkWellProps) {
  const [target, setTarget] = useState<PlayerId | null>(null);
  const [choosing, setChoosing] = useState(false);
  if (player.ability !== "poisonedContract") return null;
  const { ink } = player.scribe;
  const full = ink >= INK_MAX;
  const opponents = rivalsOf(players, player.id);
  const button = "rounded-md px-1.5 py-0.5 text-[9px] font-bold text-white transition disabled:opacity-40";
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-rose-950/40 px-2 py-1 ring-1 ring-rose-400/25">
      <div className="flex items-center gap-1.5">
        <span className="text-[9px] font-black tracking-widest text-rose-200 uppercase">Tinta</span>
        <span className="flex gap-0.5" aria-label={`${ink} de ${INK_MAX} gotas`}>
          {Array.from({ length: INK_MAX }, (_, index) => (
            <span
              key={index}
              className={cn(
                "size-2.5 rounded-full",
                index < ink ? "bg-rose-500 shadow-[0_0_6px_#f43f5e]" : "bg-rose-950 ring-1 ring-rose-400/30",
              )}
            />
          ))}
        </span>
        <button
          type="button"
          disabled={!full || !canAct || opponents.length === 0}
          onClick={() => setChoosing(true)}
          className={cn(button, "bg-rose-600 hover:bg-rose-500")}
        >
          Escrever profecia
        </button>
      </div>
      {choosing && target === null && (
        <ul className="flex flex-wrap gap-1">
          {opponents.map((opponent) => (
            <li key={opponent.id}>
              <button
                type="button"
                onClick={() => setTarget(opponent.id)}
                className={cn(button, "bg-zinc-700 hover:bg-zinc-600")}
              >
                {opponent.name}
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={() => setChoosing(false)} className={cn(button, "text-zinc-300")}>
              Fechar
            </button>
          </li>
        </ul>
      )}
      {choosing &&
        target !== null &&
        createPortal(
          <ClausePicker
            title="Profecia Sanguínea"
            subtitle={`Cláusulas secretas para o próximo turno de ${players.find((other) => other.id === target)?.name ?? ""}.`}
            count={PROPHECY_CLAUSES}
            onPick={(clauses) => {
              onWrite(target, clauses);
              setTarget(null);
              setChoosing(false);
            }}
            onCancel={() => {
              setTarget(null);
              setChoosing(false);
            }}
          />,
          document.body,
        )}
    </div>
  );
}
