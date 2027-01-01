/** What the view says each figure is doing now: the token's motion and its effects follow these. */
import { isSeated } from "@/game/domain/core/playerStatus";
import type { Player } from "@/game/domain/types";
import type { MatchView, TileEffectView } from "../../model/matchView";
import { effectKey } from "../vfx/effectKey";
import { kissTarget } from "./tokenCues";
import type { TokenSignals } from "../effects";
import { HITS_DEALT, HITS_TAKEN, type Hit } from "./impact";
import { ARRIVE_SECONDS } from "./motion";

export function tokenSignals(view: MatchView, player: Player): TokenSignals {
  const { effect } = view;
  const { trample, drag, dash, cast, rebirth, graveHands } = view.fx;
  const id = player.id;
  const own = effect?.playerId === id ? effect : null;
  const isDashing = dash?.playerId === id && !dash.arrived;
  return {
    isTeleporting:
      isTeleport(own) ||
      // Spat out by a frog, back over the road in one arc.
      own?.beast?.act === "frogSpat" ||
      // Thrown back by a Susanoo, they fly the tile back.
      (trample?.susanoo === true && trample.victim === id && trample.phase === "flying"),
    isArriving: view.walkEnd?.playerId === id && view.walkEnd.tile === player.position,
    arriveSeconds: view.walkEnd?.seconds ?? ARRIVE_SECONDS,
    isDashing,
    isFuryAwake: view.abilityInUse === "dormantFury" && view.activePlayerId === id && !isDashing,
    isActive: view.activePlayerId === id,
    isPowered: view.poweredPlayerId === id,
    // Trampled, they get up off their chair to be shoved; carried along a walk, they only sit back down at its end.
    isResting:
      isSeated(player) &&
      !(trample?.victim === id && trample.phase !== "over") &&
      !(view.walkEnd?.playerId === id && view.walkEnd.tile !== player.position),
    shove:
      trample?.by === id && !trample.susanoo && (trample.phase === "shove" || trample.phase === "flying")
        ? trample.id
        : null,
    repels: trample?.susanoo && trample.by === id && trample.phase === "flying" ? trample.id : null,
    punches: view.fx.beast?.act === "punched" && view.fx.beast.playerId === id ? view.fx.beast.id : null,
    slashes: view.fx.slash?.playerId === id ? view.fx.slash.id : null,
    eclipsed: view.fx.eclipse?.playerId === id ? view.fx.eclipse.id : null,
    entranced: view.fx.entranced?.playerId === id,
    knocked: trample?.victim === id && trample.phase === "flying" ? trample.id : null,
    hop: own?.kind === "enchanted" && own.enchanted?.owner === id ? effectKey(own) : null,
    dragged:
      drag?.targetId === id && (drag.phase !== "over" || effect?.kind === "dragged")
        ? { id: drag.id, phase: drag.phase }
        : rebirth?.playerId === id
          ? { id: REBIRTH_DRAG + rebirth.id, phase: rebirth.phase === "fall" ? "sink" : "over", willing: true }
          : null,
    gate: own && GATES.has(own.kind) ? { id: effectKey(own), phase: player.position === own.to ? "out" : "in" } : null,
    cast: cast?.playerId === id ? cast : null,
    abilityCast: own?.kind === "abilityUsed" ? effectKey(own) : null,
    fell: own?.kind === "fallen" ? effectKey(own) : null,
    verdict: view.fx.verdict?.judgeId === id ? view.fx.verdict.id : null,
    outburst: outburstOf(view, id, own),
    emote: emoteOf(view, id),
    weeded: own?.kind === "weeded" ? effectKey(own) : null,
    // Only stepping onto a wall's tile mid-walk crosses it: a wall raised under someone, or a teleport onto it, doesn't.
    overWall: view.walkEnd?.playerId === id && view.elementals.walls.some((wall) => wall.tile === player.position),
    hauled: isHauled(view, id),
    gripped:
      graveHands?.playerIds.includes(id) === true ||
      (view.fx.beast?.act === "attack" &&
        view.beasts.some((beast) => beast.id === view.fx.beast?.beastId && beast.kind === "frog")),
    duelling: view.fx.dead?.act === "duel" && view.fx.dead.playerId === id,
    hit: hitOf(view, id, own),
  };
}

/** In the wolf's or the frog's jaws, on its tongue, at the end of the spider's thread or in hands out of the grave. */
function isHauled(view: MatchView, id: string): boolean {
  if (view.fx.graveHands?.playerIds.includes(id)) return true;
  const { beast } = view.fx;
  if (!beast) return false;
  if (beast.act === "tongue") return beast.playerId === id;
  if (beast.act !== "attack" && beast.act !== "pull" && beast.act !== "arrive") return false;
  const holder = view.beasts.find((candidate) => candidate.id === beast.beastId);
  if (holder?.kind === "wolf" || holder?.kind === "frog") return beast.act === "attack" && beast.playerId === id;
  return holder?.kind === "spider" && holder.targets.includes(id) && view.effect?.kind === "beast";
}

/** The hardest hit landing on (or dealt by) anyone this moment: the scene stops for it (see SceneClock). */
export function strongestHit(view: MatchView): Hit | null {
  let strongest: Hit | null = null;
  for (const player of view.players) {
    const hit = hitOf(view, player.id, view.effect?.playerId === player.id ? view.effect : null);
    if (hit && hit.strength > (strongest?.strength ?? 0)) strongest = hit;
  }
  return strongest;
}

/** Sent flying (or doing the sending) at the trample's contact, or struck by an effect shown over them. */
function hitOf(view: MatchView, id: string, own: TileEffectView | null): Hit | null {
  const { trample } = view.fx;
  if (trample?.phase === "flying" && (trample.victim === id || trample.by === id)) {
    const victim = trample.victim === id;
    return { id: TRAMPLE_HIT + trample.id, strength: victim ? 1 : 0.7, recoil: victim };
  }
  if (!own) return null;
  // Clawed by the skeleton they lost to.
  if (own.undead?.act === "deadDuel" && own.undead.won === false)
    return { id: effectKey(own), strength: 0.7, recoil: true };
  const taken = HITS_TAKEN[own.kind];
  if (taken !== undefined) return { id: effectKey(own), strength: taken, recoil: true };
  const dealt = HITS_DEALT[own.kind];
  return dealt === undefined ? null : { id: effectKey(own), strength: dealt, recoil: false };
}

function emoteOf(view: MatchView, id: string): TokenSignals["emote"] {
  const made = view.fx.emotes[id];
  return made ? { id: made.id, clip: made.emote } : null;
}

/** Keeps trample hit ids apart from effect keys. */
const TRAMPLE_HIT = 1_000_000;
/** Keeps rebirths apart from Hell's Drags, which sink the figure the same way. */
const REBIRTH_DRAG = 1_000_000;

/** Tenzai's gesture for each element he bends, and for all four at once. */
const BENDING_CLIPS = { earth: "quake", water: "tide", fire: "flare", wind: "gust", convergence: "converge" } as const;

/** A one-off clip the figure acts out: Akane's fury, Tenzai bending, punching a wall, the Grand Ball. */
function outburstOf(view: MatchView, id: string, own: TileEffectView | null): TokenSignals["outburst"] {
  const { blaze, bending, conjuring } = view.fx;
  if (conjuring?.playerId === id && conjuring.clip) return { id: 6000 + conjuring.id, clip: conjuring.clip };
  if (blaze?.playerId === id && blaze.act) return { id: blaze.id, clip: blaze.act };
  // The burst at a tile or on a bond's target is the element arriving, not him casting it.
  if (bending?.playerId === id && bending.tile === undefined && bending.targetId === undefined) {
    const clip = bending.kind in BENDING_CLIPS ? BENDING_CLIPS[bending.kind as keyof typeof BENDING_CLIPS] : null;
    if (clip) return { id: 1000 + bending.id, clip };
  }
  if (own?.kind === "wallHit") return { id: 2000 + effectKey(own), clip: "punch" };
  // Breaking the skeleton they beat.
  if (own?.undead?.act === "deadDuel" && own.undead.won) return { id: 7000 + effectKey(own), clip: "punch" };
  // Her blown kiss, turned to whoever she sends it to (see facingCue).
  if (view.effect && kissTarget(view, id) !== null) return { id: 4000 + effectKey(view.effect), clip: "kiss" };
  if (own?.kind === "loveRefused") return { id: 5000 + effectKey(own), clip: "refuse" };
  // The Grand Ball: she dances it out while the rivals are sent round the board.
  if (own?.kind === "crimsonBall" && own.love?.grand) return { id: 3000 + effectKey(own), clip: "dance" };
  return null;
}

/** Crossed by diving into a portal and out of another (see gateDive). */
export const GATES: ReadonlySet<TileEffectView["kind"]> = new Set(["teleport", "portal"]);

const TELEPORTS: ReadonlySet<TileEffectView["kind"]> = new Set(["hiddenTrap", "realmEnter", "trampled"]);

function isTeleport(effect: TileEffectView | null): boolean {
  return effect !== null && TELEPORTS.has(effect.kind);
}
