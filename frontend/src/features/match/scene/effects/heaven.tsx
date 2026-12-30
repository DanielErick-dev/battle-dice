/** The heaven cards on the figures: the Celestial Aegis while it lasts, and the light each one comes down in. */
import { useState } from "react";
import type { CardId } from "@/game/domain/cards/catalog";
import { CelestialAegis } from "../vfx/heaven/CelestialAegis";
import { HeavenlyDescent } from "../vfx/heaven/HeavenlyDescent";
import { hasGreatWings } from "./cards";
import type { TokenFx } from "./types";

/** Ascension keeps to the ability's own flash. */
const DESCENDS: ReadonlySet<string> = new Set<CardId>(["celestialLight", "heavenlyAegis"]);

export function AegisFx({ token }: { token: TokenFx }) {
  return (
    token.player.divineAegis > 0 &&
    !token.character?.armourLook && <CelestialAegis winged={hasGreatWings(token)} seated={token.live.seated} />
  );
}

export function HeavenCastFx({ token }: { token: TokenFx }) {
  // Kept past the cast itself, which is over before the feathers land.
  const [shown, setShown] = useState<number | null>(null);
  const cast = token.cast && DESCENDS.has(token.cast.card.cardId) ? token.cast.id : null;
  if (cast !== null && cast !== shown) setShown(cast);
  return shown !== null && <HeavenlyDescent key={shown} />;
}
