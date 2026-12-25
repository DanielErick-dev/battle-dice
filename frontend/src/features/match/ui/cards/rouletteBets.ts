import { rouletteVictims } from "@/game/domain/characters/jester/cards";
import type { RouletteColour } from "@/game/domain/characters/jester/types";
import type { CardPlayContext } from "./cardBlockReason";

export interface RouletteBet {
  colour: RouletteColour;
  label: string;
  /** Who a win would throw back, or that it would be nobody. */
  hits: string;
  /** Static class names, so Tailwind keeps them. */
  tone: string;
}

/** Both of the Roulette's bets, each naming the opponents standing on it. */
export function rouletteBets({ table, player, players }: CardPlayContext): RouletteBet[] {
  const hits = (colour: RouletteColour) =>
    rouletteVictims(table.board, players, player.id, colour)
      .map(({ name }) => name)
      .join(", ") || "ninguém agora";
  return [
    { colour: "red", label: "Vermelho · casas pares", hits: hits("red"), tone: "bg-red-700 hover:bg-red-600" },
    { colour: "black", label: "Preto · casas ímpares", hits: hits("black"), tone: "bg-zinc-950 hover:bg-zinc-800" },
  ];
}
