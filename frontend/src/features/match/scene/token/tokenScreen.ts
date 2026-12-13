export interface ScreenPoint {
  x: number;
  y: number;
}

/** Each token's chest on screen in CSS px from the canvas's top-left, written each frame; absent while unseen. */
export const tokenScreen = new Map<string, ScreenPoint>();

/** Writes a projected point into `out` in CSS px; false when it falls outside the view depth (behind the camera). */
export function ndcToCss(ndc: { x: number; y: number; z: number }, width: number, height: number, out: ScreenPoint) {
  if (!(ndc.z >= -1 && ndc.z <= 1)) return false;
  out.x = ((ndc.x + 1) / 2) * width;
  out.y = ((1 - ndc.y) / 2) * height;
  return true;
}
