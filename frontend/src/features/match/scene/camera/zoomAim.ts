import { Plane, Vector3, type Ray } from "three";
import { FIGURE_HEIGHT } from "@/features/characters/core/figure";

/** How near the pointer has to pass a figure's middle to mean that figure. */
const REACH = 1.6;

export interface ZoomAim {
  /** The figure pointed at; null for bare ground. */
  figure: string | null;
  at: Vector3;
}

/** What the viewer is zooming in on: the figure under the pointer, or whatever lies there `level` with the camera's aim. */
export function zoomAim(ray: Ray, figures: ReadonlyMap<string, Vector3>, level: number): ZoomAim | null {
  let best: ZoomAim | null = null;
  let nearest = REACH;
  for (const [figure, feet] of figures) {
    const middle = new Vector3(feet.x, feet.y + FIGURE_HEIGHT / 2, feet.z);
    const distance = ray.distanceToPoint(middle);
    if (distance >= nearest) continue;
    nearest = distance;
    best = { figure, at: feet.clone() };
  }
  if (best) return best;
  const at = ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -level), new Vector3());
  return at && { figure: null, at };
}
