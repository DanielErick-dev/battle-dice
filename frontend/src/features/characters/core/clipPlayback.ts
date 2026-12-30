/** How each character clip plays and blends into the next (see CharacterModel). */
import type { CharacterClip } from "..";

interface ClipPlayback {
  /** Playback speed: the run cycle is sped up to match how fast tokens cover a tile. */
  speed: number;
  /** Played once, holding its last pose until the next clip takes over. */
  once: boolean;
}

export const CLIP_PLAYBACK: Readonly<Record<CharacterClip, ClipPlayback>> = {
  idle: { speed: 1, once: false },
  run: { speed: 1.35, once: false },
  cast: { speed: 1, once: true },
  intro: { speed: 1, once: true },
  showcase: { speed: 1, once: false },
  float: { speed: 1, once: false },
  dash: { speed: 1, once: true },
  land: { speed: 1, once: true },
  shove: { speed: 1, once: true },
  knocked: { speed: 1, once: true },
  rest: { speed: 1, once: false },
  hop: { speed: 1, once: true },
  brake: { speed: 1, once: true },
  sit: { speed: 1, once: true },
  guard: { speed: 1, once: true },
  scoff: { speed: 1, once: true },
  strike: { speed: 1, once: true },
  fume: { speed: 1, once: true },
  quake: { speed: 1, once: true },
  tide: { speed: 1, once: true },
  flare: { speed: 1, once: true },
  gust: { speed: 1, once: true },
  meditate: { speed: 1, once: true },
  lotus: { speed: 1, once: false },
  vault: { speed: 1, once: true },
  punch: { speed: 1, once: true },
  ouch: { speed: 1.4, once: true },
  limp: { speed: 1, once: false },
  dance: { speed: 1, once: true },
  kiss: { speed: 1, once: true },
  refuse: { speed: 1, once: true },
  ignite: { speed: 1, once: true },
  summon: { speed: 1, once: true },
  signature: { speed: 1, once: true },
  victory: { speed: 1, once: true },
  triumph: { speed: 1, once: false },
  defeat: { speed: 1, once: false },
  laugh: { speed: 1, once: true },
  wave: { speed: 1, once: true },
  help: { speed: 1, once: false },
  leap: { speed: 1, once: true },
  warm: { speed: 1, once: true },
  chat: { speed: 1, once: true },
};

/** Clips lent to every body without its own (SHARED_CLIPS in scripts/characters/manifest.mjs). */
export const SHARED_CLIPS: ReadonlySet<CharacterClip> = new Set([
  "knocked",
  "rest",
  "vault",
  "punch",
  "ouch",
  "limp",
  "victory",
  "triumph",
  "defeat",
  "laugh",
  "wave",
  "help",
  "leap",
  "warm",
  "chat",
]);

export const CHARACTER_CLIPS = Object.keys(CLIP_PLAYBACK) as readonly CharacterClip[];

/** Hand over before a one-shot ends so the blend starts mid-motion instead of melting from a frozen last pose. */
export const HANDOVER_SECONDS = 0.4;
const HANDOVER_SHARE = 0.15;

/** Seconds a clip of `duration` is shown before the next takes over (one-shots hand over early). */
export function shownSeconds(clip: CharacterClip, duration: number): number {
  return CLIP_PLAYBACK[clip].once ? duration - Math.min(HANDOVER_SECONDS, duration * HANDOVER_SHARE) : duration;
}

/** Seconds to blend from one clip into the next. */
export const CROSSFADE_SECONDS = 0.25;
/** Slower blend out of an intro, cast or landing, so its final pose settles into the next loop. */
export const SETTLE_CROSSFADE_SECONDS = 0.6;
/** Sitting down on the chair, and getting up off it: unhurried. */
export const SIT_CROSSFADE_SECONDS = 1.2;
/** Straight from a run onto the chair: quick, or the legs keep running through it as it appears. */
export const RUN_TO_SIT_CROSSFADE_SECONDS = 0.3;

/** Out of a big gesture (a punch, a bending, being knocked flat) into a stance: 0.25 s snapped out of the held pose. */
export const GESTURE_CROSSFADE_SECONDS = 0.45;

const SETTLING: ReadonlySet<CharacterClip> = new Set(["intro", "cast", "land", "guard", "strike"]);
const GESTURES: ReadonlySet<CharacterClip> = new Set([
  "knocked",
  "punch",
  "quake",
  "flare",
  "tide",
  "gust",
  "fume",
  "scoff",
]);

/** How long `next` takes to blend in over `previous`. */
export function crossfadeSeconds(previous: CharacterClip | null, next: CharacterClip): number {
  if (next === "rest" && previous === "sit") return CROSSFADE_SECONDS;
  if (next === "rest" && previous === "run") return RUN_TO_SIT_CROSSFADE_SECONDS;
  if (next === "rest" || previous === "rest") return SIT_CROSSFADE_SECONDS;
  if (previous !== null && SETTLING.has(previous)) return SETTLE_CROSSFADE_SECONDS;
  // Running off again, the legs must pick up at once.
  if (previous !== null && GESTURES.has(previous) && next !== "run") return GESTURE_CROSSFADE_SECONDS;
  return CROSSFADE_SECONDS;
}

/** A missing victory or triumph shows off, a missing showcase or float idles; any other missing clip keeps the current one going. */
export function clipToPlay(
  wanted: CharacterClip,
  has: (clip: CharacterClip) => boolean,
  playing: CharacterClip | null,
): CharacterClip {
  if (has(wanted)) return wanted;
  const joy = wanted === "victory" || wanted === "triumph";
  if (joy && has("showcase")) return "showcase";
  if (joy || wanted === "defeat" || wanted === "showcase" || wanted === "float") return "idle";
  return playing ?? "idle";
}
