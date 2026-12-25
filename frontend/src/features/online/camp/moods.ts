import type { RandomSource } from "@/game/domain/core/random";

/** What someone does while they wait, between long spells of just standing there. */
export type Mood = "warm" | "chat";

/** Seconds standing at rest between two of them. */
const REST = { least: 4, more: 9 };
const WARM_SHARE = 0.6;

export interface NextMood {
  mood: Mood;
  after: number;
}

/** What comes next and how many seconds from now; nobody talks to thin air. */
export function nextMood(random: RandomSource, neighbour: boolean): NextMood {
  const mood = neighbour && random() > WARM_SHARE ? "chat" : "warm";
  return { mood, after: REST.least + random() * REST.more };
}

/** The place nearest to `from` on the same side of the fire, close enough to talk to, or null. */
export function neighbourOf<S extends { x: number; z: number }>(from: S, all: Iterable<S>): S | null {
  let nearest: S | null = null;
  let best = 1.8;
  for (const spot of all) {
    if (spot === from || spot.x * from.x < 0) continue;
    const away = Math.hypot(spot.x - from.x, spot.z - from.z);
    if (away < best) [nearest, best] = [spot, away];
  }
  return nearest;
}

/** How far a head turns to look at something: `yaw` to the left, `pitch` down, in radians. */
export interface Look {
  yaw: number;
  pitch: number;
}

const MOST = { yaw: 0.85, pitch: 0.4 };
const EYES = 1.55;

/** The look from someone standing at `from` (turned by `turn`) to a point. */
export function lookAt(
  from: { x: number; z: number; turn: number },
  [x, y, z]: readonly [number, number, number],
): Look {
  const [ahead, away] = [Math.atan2(x - from.x, z - from.z), Math.hypot(x - from.x, z - from.z)];
  const yaw = Math.atan2(Math.sin(ahead - from.turn), Math.cos(ahead - from.turn));
  const pitch = Math.atan2(EYES - y, away);
  return {
    yaw: Math.max(-MOST.yaw, Math.min(MOST.yaw, yaw)),
    pitch: Math.max(-MOST.pitch, Math.min(MOST.pitch, pitch)),
  };
}
