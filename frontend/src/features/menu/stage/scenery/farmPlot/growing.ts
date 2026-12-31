/** What his hoe does to the plot: `since` counts from the first blow (null before it). */
import { clamp01, smoothstep } from "@/features/characters/shared/easing";

/** The second blow, after the first. */
export const SECOND_BLOW = 1.167;
const BLOWS = [0, SECOND_BLOW];

/** Springs past its height and back as it comes up. */
const sprung = (t: number) => (t <= 0 ? 0 : 1 - Math.exp(-4.2 * t) * Math.cos(7.5 * t));

/** How grown a plant `away` from the blade is, of its full height: a sprout, then half up, then all the way. */
export function grownAt(since: number | null, away: number): number {
  const sprout = 0.1;
  if (since === null) return sprout;
  const lag = away * 0.32;
  return sprout + 0.38 * sprung(since - lag) + 0.52 * sprung(since - SECOND_BLOW - lag);
}

/** The latest blow and how long ago it fell. */
export function blowAt(since: number | null): { blow: number; ago: number } | null {
  if (since === null) return null;
  const blow = since >= SECOND_BLOW ? 1 : 0;
  return { blow, ago: since - BLOWS[blow]! };
}

const GRAVITY = 4.2;

/** Where a clod thrown up at `speed` is, `ago` seconds after: up and down, then still where it fell. */
export function clodAt(speed: { out: number; up: number }, ago: number): { out: number; up: number } {
  const landed = (2 * speed.up) / GRAVITY;
  const t = Math.min(ago, landed);
  return { out: speed.out * t, up: speed.up * t - (GRAVITY * t * t) / 2 };
}

interface Spot {
  x: number;
  z: number;
}
export type YardClip = "idle" | "peck" | "walk" | "flutter" | "crow";

/** Seconds a bird scratches about at each stop. */
const STAY = 8.4;

/** Where a bird is on its round at `t`, which way it looks, and whether it's walking. */
export function roundAt(stops: readonly Spot[], pace: number, t: number): Spot & { turn: number; walking: boolean } {
  const legs = stops.map((from, index) => {
    const to = stops[(index + 1) % stops.length]!;
    return { from, to, walk: Math.hypot(to.x - from.x, to.z - from.z) / pace };
  });
  let left = t % legs.reduce((sum, { walk }) => sum + STAY + walk, 0);
  for (const [index, { from, to, walk }] of legs.entries()) {
    const heading = Math.atan2(to.x - from.x, to.z - from.z);
    if (left < STAY) {
      const before = legs[(index + legs.length - 1) % legs.length]!;
      const came = Math.atan2(before.to.x - before.from.x, before.to.z - before.from.z);
      // It turns to the next stop over the last moments of its stay.
      return { ...from, turn: turned(came, heading, smoothstep(clamp01((left - STAY + 0.5) / 0.5))), walking: false };
    }
    left -= STAY;
    if (left < walk) {
      const share = left / walk;
      return { x: from.x + (to.x - from.x) * share, z: from.z + (to.z - from.z) * share, turn: heading, walking: true };
    }
    left -= walk;
  }
  return { ...stops[0]!, turn: 0, walking: false };
}

/** From one heading to another the short way round. */
function turned(from: number, to: number, share: number): number {
  const by = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + by * share;
}

const FLUTTER = 1.5;
const CROW = { first: SECOND_BLOW + 0.75, seconds: 3.2, every: 19 };

/** What bird `index` does about the blows: they startle everyone, and `crows` then has something to say about it. */
export function startledAt(
  since: number | null,
  index: number,
  crows: boolean,
): { clip: YardClip; key: number } | null {
  if (since === null) return null;
  const jumped = since - 0.04 - index * 0.07;
  if (jumped > 0 && jumped < FLUTTER) return { clip: "flutter", key: 0 };
  const called = since - CROW.first;
  if (crows && called > 0 && called % CROW.every < CROW.seconds)
    return { clip: "crow", key: Math.floor(called / CROW.every) };
  return null;
}

/** How big butterfly `lag` (0 to 1) is: they come once the flowers are open. */
export function flownInAt(since: number | null, lag: number): number {
  return since === null ? 0 : smoothstep(clamp01((since - SECOND_BLOW - 0.5 - lag * 2) / 0.7));
}
