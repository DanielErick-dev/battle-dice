/** The shape of a bent element: a rope of points that chases his hand, curls round him and flies off when he lets go. */
import type { Element } from "@/game/domain/types";

/** Points in a row, x y z each, the head first. */
export type Chain = Float32Array;

export interface StreamShape {
  /** How many points, how far apart they may trail, and how thick the stream is (against a figure 1.7 tall). */
  nodes: number;
  spacing: number;
  radius: number;
  /** Turns the tail makes round him (radians a second), and how fast it rises (or falls). */
  swirl: number;
  rise: number;
  /** How far it sways off its line as it flows. */
  sway: number;
}

export const STREAMS: Readonly<Record<Exclude<Element, "earth">, StreamShape>> = {
  water: { nodes: 34, spacing: 0.075, radius: 0.085, swirl: 2.2, rise: -0.05, sway: 0.05 },
  fire: { nodes: 26, spacing: 0.06, radius: 0.17, swirl: 0.8, rise: 0.9, sway: 0.03 },
  wind: { nodes: 34, spacing: 0.085, radius: 0.095, swirl: 4.2, rise: 0.25, sway: 0.09 },
};

/** Nothing bent passes through his body: this far off his middle, at least. */
const BODY_RADIUS = 0.42;

export function createChain(nodes: number): Chain {
  return new Float32Array(nodes * 3);
}

/** The whole rope gathered at one point. */
export function gather(chain: Chain, x: number, y: number, z: number): void {
  for (let i = 0; i < chain.length; i += 3) [chain[i], chain[i + 1], chain[i + 2]] = [x, y, z];
}

/** Moves the head to (x, y, z) and drags the rest after it, the tail curling round the middle of the figure. */
export function chase(
  chain: Chain,
  head: readonly [number, number, number],
  shape: Pick<StreamShape, "spacing" | "swirl" | "rise">,
  delta: number,
): void {
  [chain[0], chain[1], chain[2]] = head;
  const count = chain.length / 3;
  for (let i = 1; i < count; i++) {
    const at = i * 3;
    const share = i / (count - 1);
    const turn = shape.swirl * share * delta;
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    let x = chain[at]! * cos + chain[at + 2]! * sin;
    let y = chain[at + 1]! + shape.rise * share * delta;
    let z = chain[at + 2]! * cos - chain[at]! * sin;
    const off = Math.hypot(x, z);
    // Eased out of his body near the tail; by the hand it goes where the hand goes.
    if (off < BODY_RADIUS && off > 1e-4) {
      const push = 1 + (BODY_RADIUS / off - 1) * Math.min(1, share * 3) * Math.min(1, delta * 10);
      x *= push;
      z *= push;
    }
    const [dx, dy, dz] = [x - chain[at - 3]!, y - chain[at - 2]!, z - chain[at - 1]!];
    const length = Math.hypot(dx, dy, dz);
    if (length > shape.spacing) {
      const pull = shape.spacing / length;
      [x, y, z] = [chain[at - 3]! + dx * pull, chain[at - 2]! + dy * pull, chain[at - 1]! + dz * pull];
    }
    [chain[at], chain[at + 1], chain[at + 2]] = [x, y, z];
  }
}

/** Seconds a stream let go flies on for, and how fast; then it has spent itself. */
export const FLIGHT_SECONDS = 0.75;
const FLIGHT_SPEED = 6.5;

/** Where the head is `t` seconds after he let it go from `from`, along `way` (level, a unit long): a flat, dipping arc. */
export function flight(
  from: readonly [number, number, number],
  way: readonly [number, number],
  t: number,
): [number, number, number] {
  const reach = FLIGHT_SPEED * Math.min(t, FLIGHT_SECONDS);
  return [from[0] + way[0] * reach, Math.max(0.1, from[1] + 0.5 * t - 2.2 * t * t), from[2] + way[1] * reach];
}

/** How thick the stream is along itself (0 the head, 1 the tail): a rounded head, a long tapering tail. */
export function thickness(along: number): number {
  return Math.sqrt(Math.min(1, along * 9 + 0.04)) * Math.pow(Math.max(0, 1 - along), 0.65);
}

/**
 * Writes a tube round the chain into `positions` and `normals`, `sides` + 1 points round each node; its frame is
 * carried from node to node, so it never flips. Nodes on the same spot are fine.
 */
export function tubeInto(
  chain: Chain,
  sides: number,
  radiusAt: (along: number) => number,
  positions: Float32Array,
  normals: Float32Array,
): void {
  const count = chain.length / 3;
  let [tx, ty, tz] = [0, 0, 1];
  let [nx, ny, nz] = [0, 1, 0];
  for (let i = 0; i < count; i++) {
    const [from, to] = [Math.max(0, i - 1) * 3, Math.min(count - 1, i + 1) * 3];
    const [dx, dy, dz] = [
      chain[to]! - chain[from]!,
      chain[to + 1]! - chain[from + 1]!,
      chain[to + 2]! - chain[from + 2]!,
    ];
    const step = Math.hypot(dx, dy, dz);
    if (step > 1e-5) [tx, ty, tz] = [dx / step, dy / step, dz / step];
    // Last node's normal with what now lies along the tube taken out.
    const lean = nx * tx + ny * ty + nz * tz;
    let [ax, ay, az] = [nx - lean * tx, ny - lean * ty, nz - lean * tz];
    let size = Math.hypot(ax, ay, az);
    if (size < 1e-3) {
      [ax, ay, az] = Math.abs(tx) < 0.9 ? [1 - tx * tx, -tx * ty, -tx * tz] : [-ty * tx, 1 - ty * ty, -ty * tz];
      size = Math.hypot(ax, ay, az);
    }
    [nx, ny, nz] = [ax / size, ay / size, az / size];
    const [bx, by, bz] = [ty * nz - tz * ny, tz * nx - tx * nz, tx * ny - ty * nx];
    const radius = radiusAt(i / (count - 1));
    for (let j = 0; j <= sides; j++) {
      const angle = (j / sides) * Math.PI * 2;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const [ox, oy, oz] = [nx * c + bx * s, ny * c + by * s, nz * c + bz * s];
      const at = (i * (sides + 1) + j) * 3;
      [normals[at], normals[at + 1], normals[at + 2]] = [ox, oy, oz];
      positions[at] = chain[i * 3]! + ox * radius;
      positions[at + 1] = chain[i * 3 + 1]! + oy * radius;
      positions[at + 2] = chain[i * 3 + 2]! + oz * radius;
    }
  }
}
