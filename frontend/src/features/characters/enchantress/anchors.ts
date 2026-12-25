import { Shape, Vector3, type Object3D } from "three";

/** The head joint her kiss leaves from, and the figure it belongs to. */
export interface Lips {
  head: Object3D;
  figure: Object3D;
}

/** The live figures her spells tie to: where each stands, and its hand and heart joints while it's mounted. */
export interface FigureAnchors {
  positions: ReadonlyMap<string, Vector3>;
  joints: ReadonlyMap<string, { hand: Object3D | null; heart: Object3D | null; lips?: Lips | null }>;
}

/** Heights on a standing figure for when its joints aren't known: her hand, and their heart. */
const HAND_LIFT = new Vector3(0, 1.15, 0);
const HEART_LIFT = new Vector3(0, 1.35, 0);
/** The heart joint sits mid-chest: what reaches it is tied this far out on the side facing the other end. */
const CHEST_DEPTH = 0.22;

const facing = new Vector3();

/** `id`'s right hand, or a hand's height over where they stand (or `fallback`, their tile). */
export function handOf(out: Vector3, figures: FigureAnchors, id: string, fallback?: readonly number[]): Vector3 {
  const hand = figures.joints.get(id)?.hand;
  if (hand) return hand.getWorldPosition(out);
  return standing(out, figures.positions.get(id), fallback).add(HAND_LIFT);
}

/** The middle of `id`'s chest, inside the body. */
export function chestOf(out: Vector3, figures: FigureAnchors, id: string, fallback?: readonly number[]): Vector3 {
  const heart = figures.joints.get(id)?.heart;
  if (heart) return heart.getWorldPosition(out);
  return standing(out, figures.positions.get(id), fallback).add(HEART_LIFT);
}

/** `id`'s chest on the side facing `from` (so a line to it doesn't go through them). */
export function heartOf(
  out: Vector3,
  figures: FigureAnchors,
  id: string,
  from: Vector3,
  fallback?: readonly number[],
): Vector3 {
  chestOf(out, figures, id, fallback);
  facing.subVectors(from, out).setY(0);
  if (facing.lengthSq() > 1e-6) out.addScaledVector(facing.normalize(), CHEST_DEPTH);
  return out;
}

function standing(out: Vector3, live: Vector3 | undefined, fallback: readonly number[] = []): Vector3 {
  return live ? out.copy(live) : out.set(fallback[0] ?? 0, fallback[1] ?? 0, fallback[2] ?? 0);
}

/** A heart's outline one unit across, its middle on the origin. */
export function heartShape(): Shape {
  const shape = new Shape();
  shape.moveTo(0, -0.5);
  shape.bezierCurveTo(-0.15, -0.3, -0.55, -0.1, -0.5, 0.2);
  shape.bezierCurveTo(-0.45, 0.5, -0.05, 0.5, 0, 0.25);
  shape.bezierCurveTo(0.05, 0.5, 0.45, 0.5, 0.5, 0.2);
  shape.bezierCurveTo(0.55, -0.1, 0.15, -0.3, 0, -0.5);
  return shape;
}
