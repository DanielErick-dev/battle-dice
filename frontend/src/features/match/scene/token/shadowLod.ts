import { Mesh, type Object3D } from "three";

/** Past this far from the camera a figure only keeps its soft contact shadow: the skinned one costs a whole redraw. */
const SHADOW_DISTANCE = 40;
/** A little either side of the line, so a figure on the edge doesn't flicker between the two. */
const MARGIN = 3;

/** Whether a figure this far off throws its real shadow, given whether it does now. */
export function throwsShadow(distance: number, now: boolean): boolean {
  return distance < SHADOW_DISTANCE + (now ? MARGIN : -MARGIN);
}

/** The meshes under `root` that cast a shadow now, to switch off and back on together. */
export function shadowCasters(root: Object3D): Mesh[] {
  const casters: Mesh[] = [];
  root.traverse((node) => {
    if (node instanceof Mesh && node.castShadow) casters.push(node);
  });
  return casters;
}
