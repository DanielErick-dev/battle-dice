import { aimWard } from "../core/playerStatus";
import { judgeAim } from "../characters/themis/verdict";
import { answerLove } from "../characters/enchantress/charm";
import type { AbilityId } from "./ability";
import type { Player, PlayerId } from "../core/state";
import { playerIn, type Draft } from "../core/draft";

/** Who an aimed ability strikes, and who it comes from, once Themis and the target's protections have had their say. */
type Aim = { by: PlayerId; at: PlayerId; turned: boolean };

/** `judged`: this same cast has already gone before her, aimed at someone else. */
interface AimOptions {
  judged?: boolean;
}

/** A marked attacker meets Themis's verdict (turned on them); otherwise null when a ward turned it away or love lost it (spent). */
export function aimAbility(
  draft: Draft,
  playerId: PlayerId,
  target: Player,
  ability: AbilityId,
  { judged = false }: AimOptions = {},
): Aim | null {
  const judgeId = judged ? null : judgeAim(draft, playerId, target.id, { ability });
  if (judgeId) return { by: judgeId, at: playerId, turned: true };
  const struck = answerLove(draft, playerId, target.id, { ability });
  if (struck === null) return null;
  // Her Love Shield may have turned it onto one of her charmed.
  const victim = struck === target.id ? target : playerIn(draft, struck);
  const ward = aimWard(victim);
  if (ward) {
    draft.events.push({ type: "abilityBlocked", playerId, targetId: victim.id, ability, ward });
    return null;
  }
  return { by: playerId, at: victim.id, turned: false };
}
