/** The burst any ability goes off with, unless the character acts it out in a way of their own. */
import { AbilityBurst } from "../vfx/AbilityBurst";
import { SwordImpact } from "../vfx/TrapSmash";
import type { TokenFx } from "./types";

/** The Fallen Angel's fire. */
const HELLFIRE = "#ff2a10";

/** Pooled: mounted for the whole match and replayed on each new cast, so no use allocates or compiles anything. */
export function AbilityFlash({ token }: { token: TokenFx }) {
  const { abilityCast, character } = token;
  // Levitation, the vial, the wand, the bow's volley, a still cast and an aura of their own each are the show instead.
  if (character?.handProp || character?.castsStill || character?.castAura || character?.wand || character?.bow)
    return null;
  const color = token.charred ? HELLFIRE : token.color;
  const trigger = token.player.levitating > 0 ? null : abilityCast;
  const impact = character?.castImpactSeconds ?? null;
  return impact === null ? (
    <AbilityBurst trigger={trigger} color={color} />
  ) : (
    <>
      <AbilityBurst trigger={trigger} delay={impact} color={color} />
      <SwordImpact trigger={trigger} delay={impact} color={color} />
    </>
  );
}
