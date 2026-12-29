/** The Necromancer: the cards his Resurrection calls out of the ground. */
import { RisenCards } from "@/features/characters/necromancer/RisenCards";
import type { TokenFx } from "./types";

export function Resurrection({ token }: { token: TokenFx }) {
  // A hair before his claws tear free, so the cards come up with them.
  const delay = Math.max(0, (token.character?.castImpactSeconds ?? 0) - 0.3);
  return token.player.ability === "resurrection" && <RisenCards trigger={token.abilityCast} delay={delay} />;
}
