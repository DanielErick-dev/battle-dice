/** The timing of the Jester's show, `since` seconds after she strikes her pose (null before it). */
import { clamp01 } from "@/features/characters/shared/easing";
import { noise } from "@/features/characters/shared/hash";
import { wave } from "../kit/motion";
import { WHEEL } from "./layout";

const TAU = Math.PI * 2;

/** How far the curtain is drawn, 0 closed to 1: it flies open, swings a little past and hangs. */
export function drawnAt(since: number | null): number {
  if (since === null) return 0;
  return 1 - Math.exp(-since * 2.6) * Math.cos(since * 2.4);
}

/** A spin every so many seconds, how long it takes to die, and how far it goes: turns, and wedges past them. */
const SPIN = { every: 15, lasts: 9.5, turns: 4, wedges: 5 };
const SPUN = TAU * (SPIN.turns + SPIN.wedges / WHEEL.wedges);

/** How far the wheel has turned: flung round, slowing to a stop on a wedge, and flung again. */
export function wheelAt(since: number | null): number {
  if (since === null) return 0;
  const spin = Math.floor(since / SPIN.every);
  const through = clamp01((since - spin * SPIN.every) / SPIN.lasts);
  return SPUN * (spin + 1 - (1 - through) ** 3);
}

/** How far the pointer is pushed aside by the pegs passing under it (radians): it climbs each and snaps back. */
export function pointerAt(since: number | null): number {
  const turned = (wheelAt(since) / TAU) * WHEEL.wedges;
  const moving = since === null ? 0 : clamp01((wheelAt(since + 0.05) - wheelAt(since)) * 30);
  return 0.5 * (turned - Math.floor(turned)) ** 2 * moving;
}

const LEAP = 0.95;

/** Where card `index` of the flock is: thrown from her raised hand, then round behind her like a bird. */
export function cardBirdAt(index: number, t: number, since: number): [x: number, y: number, z: number] {
  const way = index % 2 ? 1 : -1;
  const angle = noise(index) * TAU + way * t * (0.45 + 0.3 * noise(index + 20));
  const out = 1 - Math.exp(-Math.max(0, since - index * 0.05) * 1.5);
  const round = [
    Math.cos(angle) * (0.95 + 0.4 * noise(index + 40)),
    1.55 + 0.75 * noise(index + 60) + wave(t, 0.16, 0.8, index),
    -0.42 + Math.sin(angle) * 0.3,
  ] as const;
  const hand = [0.25, 1.6, 0.1] as const;
  return hand.map((from, axis) => from + (round[axis]! - from) * out) as [number, number, number];
}

/** A die's leap at the beat: how high it is (stage units) and how many quarter turns it has tumbled. */
export function dieAt(index: number, since: number | null): { up: number; quarters: number } {
  const own = since === null ? -1 : since - index * 0.12;
  const through = clamp01(own / LEAP);
  return { up: own < 0 ? 0 : 4 * through * (1 - through) * (0.5 + 0.2 * noise(index)), quarters: through * 6 };
}
