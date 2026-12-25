/** The Necromancer: the cards his Resurrection calls out of the ground. */
import { RisenCards } from "@/features/characters/necromancer/RisenCards";
import type { TokenFx } from "./types";

export function Resurrection({ token }: { token: TokenFx }) {
  return token.player.ability === "resurrection" && <RisenCards trigger={token.abilityCast} />;
}
