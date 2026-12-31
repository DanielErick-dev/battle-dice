/** How the four elements of Tenzai's summit move: when each wakes, and the ways of the creatures that live there. */
import type { Element } from "@/game/domain/types";
import { clamp01, smoothstep } from "@/features/characters/shared/easing";
import { releasedAt } from "@/features/characters/tenzai/entrance";
import { noise } from "@/features/characters/shared/hash";
import { wave } from "../kit/motion";
import { POOL, VOLCANO } from "./layout";

/** The first element answers him this far into his intro, as it leaves his hands; the others that long after it. */
export const FIRST_WAKES = releasedAt("water");
export const WAKES: Readonly<Record<Element, number>> = {
  water: 0,
  earth: releasedAt("earth") - FIRST_WAKES,
  fire: releasedAt("fire") - FIRST_WAKES,
  wind: releasedAt("wind") - FIRST_WAKES,
};
const RISE = 0.35;
const EASE = 0.7;

/** How strongly an element surges `since` the first woke (null before it): up in a moment, then settling. */
export function surgeOf(element: Element, since: number | null): number {
  const own = since === null ? -1 : since - WAKES[element];
  return own < 0 ? 0 : smoothstep(clamp01(own / RISE)) * Math.exp(-Math.max(0, own - RISE) * EASE);
}

/** The serpent's round: wide of him, up over his shoulders on the far side, and a plunge through the pool. */
const ROUND = { wide: 1.42, deep: 1.0, pace: 0.55, middle: 0.75, climb: 0.35 };
const PLUNGE = { deep: 0.75, width: 0.5 };
const POOL_ANGLE = Math.atan2(POOL.z / ROUND.deep, POOL.x / ROUND.wide);
/** How far either side of the pool's middle (radians) it goes through the water's skin. */
const UNDER = 0.29;

/** Where the serpent is, `ahead` radians further along its round than now. */
export function serpentAt(t: number, ahead = 0): [x: number, y: number, z: number] {
  const angle = t * ROUND.pace + ahead;
  const from = Math.atan2(Math.sin(angle - POOL_ANGLE), Math.cos(angle - POOL_ANGLE));
  return [
    Math.cos(angle) * ROUND.wide,
    ROUND.middle - Math.cos(from) * ROUND.climb - PLUNGE.deep * Math.exp(-((from / PLUNGE.width) ** 2)),
    Math.sin(angle) * ROUND.deep,
  ];
}

/** Seconds since the serpent last broke the pool's skin, going in or coming out (about). */
export function sinceSplash(t: number): number {
  const period = (Math.PI * 2) / ROUND.pace;
  const under = UNDER / ROUND.pace;
  // Counted from the moment it goes in.
  const own = (((t - POOL_ANGLE / ROUND.pace + under) % period) + period) % period;
  return own < under * 2 ? own : own - under * 2;
}

/** The firebird's round: off the volcano's mouth, weaving up behind him and back over it. */
export function firebirdAt(t: number, surge: number): [x: number, y: number, z: number] {
  const angle = t * 0.75;
  const out = 1 + 0.25 * surge;
  return [
    VOLCANO.x * 0.2 + Math.cos(angle) * 1.25 * out,
    1.58 + wave(t, 0.22, 0.9) + 0.35 * surge,
    -0.75 + Math.sin(angle) * 0.42,
  ];
}

/** How far up its shaft basalt column `index` stands, 0 to 1: a slow breath, and all of them up as earth surges. */
export function columnAt(index: number, t: number, surge: number): number {
  const breath = 0.5 + 0.5 * Math.sin(t * 0.55 + noise(index) * Math.PI * 2);
  return Math.min(1, 0.35 + 0.35 * breath + 0.5 * surge);
}
