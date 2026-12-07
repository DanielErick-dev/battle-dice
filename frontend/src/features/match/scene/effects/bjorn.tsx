/** Bjorn: Untamed's frost aura and the trample's blows. */
import { useMemo, useState } from "react";
import { IceCrystalField } from "@/features/characters/bjorn/IceCrystals";
import { AbilityBurst } from "../vfx/AbilityBurst";
import { FrostAura } from "../vfx/frostAura/FrostAura";
import { SwordImpact } from "../vfx/TrapSmash";
import { KNOCKED_LANDING_SECONDS, LUNGE_SECONDS } from "../token/trample";
import type { BoardFx, TokenFx } from "./types";

/** When the blow lands without shoveImpactSeconds to time it. */
const DEFAULT_SHOVE_IMPACT_SECONDS = 0.35;

/** Comes on with the cast and stays while Untamed lasts; kept mounted once on so it melts away. */
export function UntamedAura({ token }: { token: TokenFx }) {
  const frostOn = token.player.untamed > 0 || (token.character?.castAura === "frost" && token.abilityCast !== null);
  const [frosted, setFrosted] = useState(frostOn);
  if (frostOn && !frosted) setFrosted(true);
  return frosted && <FrostAura active={frostOn} delay={token.character?.castImpactSeconds ?? 0} />;
}

/** Pooled: replayed on each new trample (on every figure, since a stolen face can trample too). */
export function ShoveImpact({ token }: { token: TokenFx }) {
  const impact = token.character?.shoveImpactSeconds ?? DEFAULT_SHOVE_IMPACT_SECONDS;
  return (
    <SwordImpact
      trigger={token.shove === null ? null : token.shoveAt}
      delay={token.hasShoveClip ? impact : LUNGE_SECONDS / 2}
      color={token.color}
    />
  );
}

/** Anyone sent flying, by a trample or a Susanoo; pooled, replayed on each new knock. */
export function KnockedBurst({ token }: { token: TokenFx }) {
  return <AbilityBurst trigger={token.knocked} delay={KNOCKED_LANDING_SECONDS} color={token.color} />;
}

/** Bjorn's ice crystals on their tiles. */
export function IceCrystals({ fx: { view, layout } }: { fx: BoardFx }) {
  const key = view.crystals.map((crystal) => crystal.tile).join(",");
  const positions = useMemo(
    () =>
      key
        .split(",")
        .filter(Boolean)
        .map((tile) => layout.position(Number(tile))),
    [key, layout],
  );
  return positions.length > 0 ? <IceCrystalField positions={positions} /> : null;
}
