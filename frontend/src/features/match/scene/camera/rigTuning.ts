import { Vector3 } from "three";
import type { BoardLayout } from "@/features/shared/board/boardLayout";
import { FIGURE_HEIGHT } from "@/features/characters/core/figure";

export const BASE_DIRECTION = new Vector3(0, 12, 12.5).normalize();
export const BASE_DISTANCE = Math.hypot(12, 12.5);
export const BASE_FOV = 40;
/** Grid extent the base distance was tuned for (the 5×4 training board). */
const BASE_WIDTH = 10.8;
const BASE_DEPTH = 8.55;
/** Below this width/height ratio the camera backs off so the framed area stays in view. */
export const FIT_ASPECT = 1.1;
/** How quickly the camera catches up with its goal (higher = snappier). */
export const FOLLOW_RATE = 3;
/** A glance darts this many times faster than the usual follow. */
export const QUICK_RATE = 3;
/** A spotlit figure is framed at its chest, from this far above the horizon (radians). */
export const SPOT_HEIGHT = FIGURE_HEIGHT * 0.55;
export const SPOT_ELEVATION = 0.42;
/** Share of the follow distance the Void is chased from while it works on a tile. */
export const CHASE_DISTANCE = 0.8;
export const CHASE_SECONDS = 2.2;
/** How quickly the camera swings round to the front of a spotlit figure, and back after. */
export const SPOT_RATE = 3.5;

/** Nearest the viewer may zoom, as a share of the follow distance. */
export const MIN_ZOOM = 0.2;
/** The wheel closes in on what it points at this much faster than on the distance, so it ends up framed. */
export const ZOOM_PULL = 1.8;
/** Zooming in past this share of the follow distance, the aim climbs from the ground to the face, all the way by the end. */
const LIFT_FROM = 0.6;
const LIFT_FULL = 0.25;
const FACE_HEIGHT = FIGURE_HEIGHT * 0.75;
export const LIFT_RATE = 8;

/** How far above the ground the camera aims from this distance. */
export function closeUpLift(distance: number, followDistance: number): number {
  const t = Math.min(1, Math.max(0, (LIFT_FROM - distance / followDistance) / (LIFT_FROM - LIFT_FULL)));
  return FACE_HEIGHT * t * t * (3 - 2 * t);
}
/** Winner close-up (distance factor) while the camera circles them. */
export const VICTORY_DISTANCE = 0.55;
export const TRAUMA_DECAY = 1.4;
export const SHAKE_AMPLITUDE = 0.45;
/** How far the lens narrows on the frame held before a blow, and how fast it leans in and lets go, per real second. */
export const HELD_ZOOM_DEGREES = 8;
export const HELD_ZOOM_IN = 9;
export const HELD_ZOOM_OUT = 16;
export const FOV_KICK_DEGREES = 9;
export const FOV_KICK_DECAY = 2.2;

/** How much bigger than the training board this layout is; scales camera, fog and stars. */
export function boardScaleFor(layout: BoardLayout): number {
  return Math.max(1, layout.width / BASE_WIDTH, layout.depth / BASE_DEPTH);
}
