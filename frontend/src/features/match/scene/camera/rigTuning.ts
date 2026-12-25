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
export const MIN_ZOOM = 0.45;
/** Depth of field starts below this share of the follow distance (a close-up, not the "Perto" framing) and peaks here. */
const BLUR_FROM = 0.95;
const BLUR_FULL = 0.6;

/** How much a close-up blurs what lies far from the figure in focus: 0 at the usual framings, 1 up close. */
export function closeUpBlur(distance: number, followDistance: number): number {
  const t = (BLUR_FROM - distance / followDistance) / (BLUR_FROM - BLUR_FULL);
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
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
