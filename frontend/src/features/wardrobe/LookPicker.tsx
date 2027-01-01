"use client";

import { Check, Lock, Shirt } from "lucide-react";
import { useEffect, useState } from "react";
import type { CharacterId } from "@/features/characters";
import { preferences, usePreference } from "@/features/settings/preferences";
import { cn } from "@/lib/utils";
import { useWardrobe, useWornLook, wearLook } from "./wardrobe";

interface LookPickerProps {
  characterId: CharacterId;
  /** Told of an outfit to show on the stage that can't be worn yet; undefined goes back to the one worn. Keep it stable. */
  onTry?: (look: string | undefined) => void;
  /** Told of the outfit just put on, null for the original. */
  onWear?: (look: string | null) => void;
  /** With each outfit's story and how to open it. */
  detailed?: boolean;
  className?: string;
}

/** A character's outfits: the original, and two that open by playing with them. A locked one can only be tried on. */
export function LookPicker({ characterId, onTry, onWear, detailed = false, className }: LookPickerProps) {
  const looks = useWardrobe(characterId);
  const worn = useWornLook(characterId);
  const allLooks = usePreference(preferences.allLooks);
  /** The one being tried on, and whose it is: another character starts over. */
  const [trying, setTrying] = useState<{ of: CharacterId; look: string } | null>(null);
  const tried = trying?.of === characterId ? trying.look : undefined;
  useEffect(() => {
    onTry?.(tried);
    return () => onTry?.(undefined);
  }, [onTry, tried]);
  const shown = tried ?? worn;
  const pick = (look: string | null, open: boolean) => {
    if (!open && look) return setTrying({ of: characterId, look });
    setTrying(null);
    if (look === worn) return;
    wearLook(characterId, look);
    onWear?.(look);
  };
  const button = (active: boolean) =>
    cn(
      "flex min-w-0 items-center gap-2.5 rounded-xl px-3 py-2 text-left ring-1 transition",
      active ? "bg-white/10 ring-2 ring-amber-300/80" : "bg-white/[0.04] ring-white/10 hover:bg-white/[0.08]",
    );
  const missing = looks.find(({ look, open }) => look.id === tried && !open);
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div
        role="radiogroup"
        aria-label="Traje"
        className={cn("grid gap-2", detailed ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-3")}
      >
        <button
          type="button"
          role="radio"
          aria-checked={shown === null}
          onClick={() => pick(null, true)}
          className={button(shown === null)}
        >
          <Shirt className="size-5 shrink-0 text-zinc-300" />
          <span className="min-w-0 flex-1 text-sm font-bold">Original</span>
          {worn === null && <Check aria-label="Em uso" className="size-4 shrink-0 text-emerald-300" />}
        </button>
        {looks.map(({ look, open, goal, done, needed }) => (
          <button
            key={look.id}
            type="button"
            role="radio"
            aria-checked={shown === look.id}
            title={open ? look.description : `${goal} com este personagem (${done}/${needed})`}
            onClick={() => pick(look.id, open)}
            className={button(shown === look.id)}
          >
            <span
              aria-hidden
              className={cn("size-5 shrink-0 rounded-full ring-1 ring-white/30", !open && "opacity-50")}
              style={{ background: `linear-gradient(135deg, ${look.swatch[0]} 50%, ${look.swatch[1]} 50%)` }}
            />
            <span className="min-w-0 flex-1">
              <span className={cn("block text-sm font-bold", !open && "text-zinc-300")}>{look.name}</span>
              {detailed && <span className="block text-xs leading-relaxed text-zinc-300">{look.description}</span>}
              {(detailed || !open) && (
                <span className={cn("block text-xs font-semibold", open ? "text-emerald-300" : "text-amber-200")}>
                  {open ? "Aberto" : `${goal} · ${done}/${needed}`}
                </span>
              )}
            </span>
            {worn === look.id ? (
              <Check aria-label="Em uso" className="size-4 shrink-0 text-emerald-300" />
            ) : (
              !open && <Lock aria-label="Fechado" className="size-4 shrink-0 text-zinc-400" />
            )}
          </button>
        ))}
      </div>
      {missing && (
        <p role="status" className="text-xs text-zinc-300">
          Só experimentando: para usar, {missing.goal.toLowerCase()} com este personagem.
        </p>
      )}
      {detailed && process.env.NODE_ENV !== "production" && (
        <label className="flex items-center gap-2 text-xs text-zinc-400">
          <input
            type="checkbox"
            checked={allLooks}
            onChange={(event) => preferences.allLooks.set(event.target.checked)}
          />
          Modo teste: todos os trajes abertos
        </label>
      )}
    </div>
  );
}
