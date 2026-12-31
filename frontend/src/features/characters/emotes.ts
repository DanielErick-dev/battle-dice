/** The gestures players make for each other, in the camp lobby and during a match. */
import type { Emote } from "@/game/application/party";
import type { CharacterId } from ".";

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

/** One gesture that is only theirs, made in Blender (signature.py, or a script of their own, in scripts/blender). */
const THEIR_OWN: Partial<Record<CharacterId, readonly EmoteChoice[]>> = {
  enchantress: [
    { id: "kiss", label: "Mandar beijo" },
    { id: "refuse", label: "Dizer que não" },
  ],
  zarek: [{ id: "signature", label: "Esmagar na mão" }],
  morwen: [{ id: "signature", label: "Tirar o chapéu" }],
  alchemist: [{ id: "signature", label: "Ouvir o frasco" }],
  monk: [{ id: "signature", label: "Reverência" }],
  archer: [{ id: "signature", label: "Fazer mira" }],
  jester: [{ id: "signature", label: "Malabarismo" }],
  necromancer: [{ id: "signature", label: "Erguer os mortos" }],
  scribe: [{ id: "signature", label: "Assinar no ar" }],
  warden: [{ id: "signature", label: "Ninguém passa" }],
  kage: [{ id: "signature", label: "Sacar a kunai" }],
  fairy: [{ id: "signature", label: "Soprar neve" }],
  zephyr: [{ id: "signature", label: "Bola de ar" }],
  themis: [{ id: "signature", label: "Pesar na balança" }],
  akane: [{ id: "signature", label: "Fogo no dedo" }],
  bjorn: [{ id: "signature", label: "Bater no peito" }],
  auric: [{ id: "signature", label: "Jogar a moeda" }],
  seraphiel: [{ id: "signature", label: "Louvar aos céus" }],
  cronos: [{ id: "signature", label: "Olhar o relógio" }],
  alva: [{ id: "signature", label: "Continência" }],
  vinicius: [{ id: "signature", label: "Enxugar o suor" }],
};

/** Everyone's gestures, then the character's own. */
export function emotesOf(character: CharacterId): readonly EmoteChoice[] {
  return [...EVERYONES, ...(THEIR_OWN[character] ?? [])];
}
