/** How a figure takes a hit: a split-second freeze, then a flinch back that springs upright (see the scene README). */
import type { TileEffectKind } from "../../model/matchView";

/** A hit landing on (or dealt by) a figure: a fresh id per hit, how hard, and whether it recoils or only freezes. */
export interface Hit {
  id: number;
  strength: number;
  recoil: boolean;
}

/** Effects that strike the one they're shown over, and how hard (0 to 1). */
export const HITS_TAKEN: Partial<Record<TileEffectKind, number>> = {
  trap: 0.8,
  hiddenTrap: 1,
  trapCurse: 0.5,
  seal: 0.6,
  specter: 0.5,
  flames: 0.7,
  repelled: 0.9,
  dragged: 0.6,
  ignited: 0.5,
  heavenBarred: 0.4,
  verdict: 0.6,
  marked: 0.4,
  corrupted: 0.35,
  firewall: 0.35,
};

/** Blasts shown over the one unleashing them: they freeze on the release instead of flinching. */
export const HITS_DEALT: Partial<Record<TileEffectKind, number>> = {
  hotBlood: 0.8,
  combustion: 0.9,
  supernova: 1,
  judgment: 0.8,
  emp: 0.7,
  magnumOpus: 0.7,
  apocalypse: 1,
};

/** What the hit does to the figure this instant. */
export interface Flinch {
  /** Animation and motion speed: near 0 during the freeze. */
  timeScale: number;
  /** Tilt back, radians. */
  lean: number;
  /** Pushed back along its facing. */
  stagger: number;
  /** Sunk into its knees. */
  dip: number;
  /** The light the hit throws on the figure, 0 to 1. */
  flash: number;
}

export const REST: Flinch = { timeScale: 1, lean: 0, stagger: 0, dip: 0, flash: 0 };

const FREEZE_BASE = 0.05;
const FREEZE_PER_STRENGTH = 0.08;
/** Barely moving while frozen, so it reads as a held frame rather than a stall. */
const FROZEN_SPEED = 0.04;
const LEAN = 0.34;
const STAGGER = 0.12;
const DIP = 0.06;
/** The spring back upright: how fast it settles and how quickly it wobbles. */
const SETTLE_RATE = 6;
const WOBBLE = 11;
/** Past this long after the freeze the figure is back as it was. */
export const FLINCH_SECONDS = 0.9;

export function freezeSeconds(strength: number): number {
  return FREEZE_BASE + FREEZE_PER_STRENGTH * strength;
}

/** The flinch `elapsed` seconds after a hit; REST once it's over. */
export function flinchAt(elapsed: number, { strength, recoil }: Pick<Hit, "strength" | "recoil">): Flinch {
  if (elapsed < 0) return REST;
  const freeze = freezeSeconds(strength);
  const after = elapsed - freeze;
  if (after > FLINCH_SECONDS) return REST;
  const frozen = after < 0;
  const timeScale = frozen ? FROZEN_SPEED : 1;
  if (!recoil) return { ...REST, timeScale };
  // The hit frame snaps to the full flinch; after the freeze it springs back with a wobble.
  const t = Math.max(0, after);
  const decay = Math.exp(-SETTLE_RATE * t);
  return {
    timeScale,
    lean: LEAN * strength * decay * Math.cos(WOBBLE * t),
    stagger: STAGGER * strength * Math.exp(-SETTLE_RATE * 0.8 * t),
    dip: DIP * strength * Math.exp(-SETTLE_RATE * 1.4 * t),
    flash: frozen ? 1 : Math.exp(-14 * t),
  };
}

/** The hit a figure is reacting to, and when it landed. */
export interface HitTracker {
  hit: Hit | null;
  at: number;
}

export function createHitTracker(): HitTracker {
  return { hit: null, at: 0 };
}

/** The flinch now: a new hit id restarts it; the same hit showing on doesn't. */
export function flinchFor(tracker: HitTracker, hit: Hit | null, now: number): Flinch {
  if (hit && hit.id !== tracker.hit?.id) {
    tracker.hit = hit;
    tracker.at = now;
  }
  return tracker.hit ? flinchAt(now - tracker.at, tracker.hit) : REST;
}
