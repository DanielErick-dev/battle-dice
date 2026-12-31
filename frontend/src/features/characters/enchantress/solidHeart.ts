import { BufferGeometry, Float32BufferAttribute, MathUtils, Vector3, type Object3D, type Vector2 } from "three";
import { heartShape } from "./anchors";

/** Her lips from the head joint, in the joint's own frame and the model's metres (MOUTH in enchantress.py). */
const MOUTH = new Vector3(0, -0.004, 0.112);

const boneScale = new Vector3();
const figureScale = new Vector3();

/** Where her lips are in the world: `figure` tells the model's metres from the head joint's own units. */
export function lipsOf(out: Vector3, head: Object3D, figure: Object3D): Vector3 {
  head.getWorldScale(boneScale);
  figure.getWorldScale(figureScale);
  return head.localToWorld(out.copy(MOUTH).multiplyScalar(figureScale.x / boneScale.x));
}

/** How thick the heart is at its middle, each way. */
const PLUMP = 0.3;
/** Rings of points from the middle to its edge, and points along each of its outline's four curves. */
const RINGS = 22;
const CORNERS = 20;
const ROUND = 0.4;

/** A smooth heart one unit across, its middle on the origin (see rubyHeart). */
export function solidHeart(): BufferGeometry {
  // Closed by its own first point: the last one would double it and leave a seam.
  const outline = heartShape().getPoints(CORNERS).slice(0, -1);
  const around = outline.length;
  const points: number[] = [];
  const faces: number[] = [];
  const middles = [1, -1].map((side) => {
    points.push(0, 0, side * PLUMP);
    return points.length / 3 - 1;
  });
  /** Where each side's rings start; the last ring is the edge, shared so the light runs smoothly over it. */
  const starts = [1, -1].map((side) => {
    const start = points.length / 3;
    for (let ring = 1; ring < RINGS; ring++) pushRing(points, outline, ring, side);
    return start;
  });
  const edge = points.length / 3;
  pushRing(points, outline, RINGS, 1);
  [0, 1].forEach((side) => {
    const at = (ring: number, index: number) =>
      ring === 0 ? middles[side]! : (ring === RINGS ? edge : starts[side]! + (ring - 1) * around) + (index % around);
    const face = (a: number, b: number, c: number) => faces.push(a, ...(side === 1 ? [b, c] : [c, b]));
    for (let ring = 0; ring < RINGS; ring++) {
      for (let index = 0; index < around; index++) {
        if (ring > 0) face(at(ring, index), at(ring + 1, index), at(ring, index + 1));
        face(at(ring, index + 1), at(ring + 1, index), at(ring + 1, index + 1));
      }
    }
  });
  const heart = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(points, 3));
  heart.setIndex(faces);
  heart.computeVertexNormals();
  return heart;
}

function pushRing(points: number[], outline: readonly Vector2[], ring: number, side: number): void {
  // Rings closer together towards the edge, where it curves over.
  const out = Math.sin((ring / RINGS) * (Math.PI / 2));
  const height = side * PLUMP * Math.sqrt(Math.max(0, 1 - out ** 2.2));
  for (const point of outline) {
    // Round near the middle, a heart only towards the edge: scaled hearts all the way in leave a hard crease.
    const reach = MathUtils.lerp(ROUND / point.length(), 1, out ** 2);
    points.push(point.x * out * reach, point.y * out * reach, height);
  }
}
