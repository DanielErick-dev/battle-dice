import type { CharacterId } from "@/features/characters";
import type { Emote } from "./api";

export interface EmoteChoice {
  id: Emote;
  label: string;
}

const EVERYONES: readonly EmoteChoice[] = [
  { id: "wave", label: "Acenar" },
  { id: "laugh", label: "Rir" },
  { id: "victory", label: "Comemorar" },
  { id: "defeat", label: "Ficar triste" },
];

const THEIR_OWN: Partial<Record<CharacterId, readonly EmoteChoice[]>> = {
  enchantress: [
    { id: "kiss", label: "Mandar beijo" },
    { id: "refuse", label: "Dizer que não" },
  ],
};

/** The gestures a character can make in the lobby: everyone's, then their own. */
export function emotesOf(character: CharacterId): readonly EmoteChoice[] {
  return [...EVERYONES, ...(THEIR_OWN[character] ?? [])];
}
