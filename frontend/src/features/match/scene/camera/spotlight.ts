/** Who the camera swings round to film from the front: a figure playing one of its own moves. */
import { REFUSAL_SECONDS } from "@/features/characters/enchantress/kissTiming";
import type { AbilityId } from "@/game/domain/types";
import type { MatchView } from "../../model/matchView";
import { effectKey } from "../vfx/effectKey";

/** A move worth seeing from the front: how close to film it (share of the follow distance) and for how long. */
interface SpotlightShot {
  /** Changes with every new move, so each one gets its shot once. */
  key: string;
  playerId: string;
  distance: number;
  seconds: number;
  /** Radians above the horizon, when higher than the usual chest shot (CameraRig's SPOT_ELEVATION). */
  elevation?: number;
}

/** Gestures that only peak well into them: watched to the end. */
const FULL_CASTS: ReadonlySet<AbilityId | undefined> = new Set<AbilityId>(["dormantFury", "timeWarp"]);

/** Ability casts, Themis turning an attack away, Bjorn's shove, the Enchantress's refusal, a lost turn and the Fall. */
export function spotlightOf(view: MatchView): SpotlightShot | null {
  const { effect } = view;
  const { trample, verdict, conjuring } = view.fx;
  // Her scale stands beside her: pulled back so it shows too.
  if (verdict && effect?.kind === "verdict")
    return { key: `verdict${verdict.id}`, playerId: verdict.judgeId, distance: 1.4, seconds: 4, elevation: 0.7 };
  if (trample && !trample.susanoo && trample.phase === "shove")
    return { key: `shove${trample.id}`, playerId: trample.by, distance: 0.7, seconds: 1.6 };
  // Kage pulling the Susanoo out of the ground: far enough back that it fits as it climbs over her and roars.
  // Before the cast itself, which is still the effect on show while she acts the jutsu out.
  // For the eclipse too, from lower down: the sky behind her is the show.
  if (conjuring?.clip === "summon" && effect?.kind === "eternalEclipse")
    return { key: `eclipse${conjuring.id}`, playerId: conjuring.playerId, distance: 1.05, seconds: 4, elevation: 0.12 };
  // Past her shoulder height, so the crescent flies out under the camera.
  if (conjuring?.clip === "ignite" && effect?.kind === "susanooSword")
    return { key: `sword${conjuring.id}`, playerId: conjuring.playerId, distance: 0.95, seconds: 1.7, elevation: 0.42 };
  if (conjuring?.clip === "ignite" && effect?.kind === "amaterasuBreeze")
    return { key: `breeze${conjuring.id}`, playerId: conjuring.playerId, distance: 0.6, seconds: 1.1 };
  if (conjuring?.clip === "summon")
    return { key: `summon${conjuring.id}`, playerId: conjuring.playerId, distance: 0.95, seconds: 3.6, elevation: 0.3 };
  if (effect?.kind === "abilityUsed")
    return {
      key: `cast${effectKey(effect)}`,
      playerId: effect.playerId,
      distance: 0.6,
      seconds: FULL_CASTS.has(effect.ability?.id) ? 3.3 : 2.7,
    };
  // Tenzai bending: held until the element has left his hands and flown.
  if (effect?.kind === "elementBent")
    return { key: `bent${effectKey(effect)}`, playerId: effect.playerId, distance: 0.8, seconds: 2.5 };
  // A lost turn (a tile, a card, Cronos halting time): seen from the front as they sit down to wait.
  if (effect?.kind === "skipTurn" || (effect?.kind === "timeBent" && effect.time === "halt"))
    return { key: `benched${effectKey(effect)}`, playerId: effect.playerId, distance: 0.7, seconds: 2.6 };
  // The Enchantress wagging her finger at whoever can't attack the one they love: close enough to read her hand.
  if (effect?.kind === "loveRefused")
    return { key: `refused${effectKey(effect)}`, playerId: effect.playerId, distance: 0.5, seconds: REFUSAL_SECONDS };
  if (effect?.kind === "fallen")
    return { key: `fall${effectKey(effect)}`, playerId: effect.playerId, distance: 0.65, seconds: 2.4 };
  return null;
}
