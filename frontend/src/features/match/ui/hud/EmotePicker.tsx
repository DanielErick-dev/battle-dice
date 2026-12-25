"use client";

import { Smile } from "lucide-react";
import { useState } from "react";
import type { CharacterId } from "@/features/characters";
import { emotesOf } from "@/features/characters/emotes";
import type { Emote } from "@/game/application/party";
import { cn } from "@/lib/utils";

interface EmotePickerProps {
  characterId: CharacterId;
  onEmote: (emote: Emote) => void;
}

/** The gestures this screen's figure can make, opened from a button beside the camera's. */
export function EmotePicker({ characterId, onEmote }: EmotePickerProps) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="pointer-events-auto relative"
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      {open && (
        <div
          role="group"
          aria-label="Gestos"
          className="hud-panel absolute bottom-full left-0 mb-2 flex w-44 flex-col p-1.5"
        >
          {emotesOf(characterId).map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                onEmote(id);
                setOpen(false);
              }}
              className="rounded-lg px-3 py-2 text-left text-sm font-bold text-zinc-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label="Gestos"
        title="Gestos"
        className={cn(
          "hud-panel grid size-11 place-items-center transition-colors hover:text-white",
          open ? "text-orange-300" : "text-zinc-300",
        )}
      >
        <Smile className="size-5" />
      </button>
    </div>
  );
}
