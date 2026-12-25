import { BufferGeometry, Float32BufferAttribute, MathUtils, Vector3, type Object3D } from "three";
import { heartShape } from "./anchors";

/** Her lips from the head joint, in the joint's own frame and the model's metres (printed by blown-kiss.py). */
const MOUTH = new Vector3(0, 0.054, 0.122);

const boneScale = new Vector3();
const figureScale = new Vector3();

/** Where her lips are in the world: `figure` tells the model's metres from the head joint's own units. */
export function lipsOf(out: Vector3, head: Object3D, figure: Object3D): Vector3 {
  head.getWorldScale(boneScale);
  figure.getWorldScale(figureScale);
  return head.localToWorld(out.copy(MOUTH).multiplyScalar(figureScale.x / boneScale.x));
}

/** How thick the heart is at its middle, each way, and the rings of points from there out to its edge. */
const PLUMP = 0.3;
/** Few and wide, so the heart is cut like a stone. */
const RINGS = 5;
/** Corners along each of the four curves of its outline. */
const CORNERS = 5;
/** The shards it breaks into. */
const SHARDS = 20;
const ROUND = 0.4;
/** The side whose triangles wind the way the outline is drawn (clockwise seen from the front). */
const OUTWARDS = -1;

/** A heart one unit across cut like a blood-red stone, its middle on the origin (see cursedHeart). */
export function solidHeart(): BufferGeometry {
  // Closed by its own first point: the last one would double it and leave a seam.
  const outline = heartShape().getPoints(CORNERS).slice(0, -1);
  const around = outline.length;
  const points: number[] = [];
  const faces: number[] = [];
  for (const side of [1, -1]) {
    const first = points.length / 3;
    points.push(0, 0, side * PLUMP);
    for (let ring = 1; ring <= RINGS; ring++) {
      // Rings closer together towards the edge, where it curves over.
      const out = Math.sin((ring / RINGS) * (Math.PI / 2));
      const height = side * PLUMP * Math.sqrt(Math.max(0, 1 - out ** 2.2));
      for (const point of outline) {
        // Round near the middle, a heart only towards the edge: scaled hearts all the way in leave a hard crease.
        const reach = MathUtils.lerp(ROUND / point.length(), 1, out ** 2);
        points.push(point.x * out * reach, point.y * out * reach, height);
      }
    }
    const at = (ring: number, index: number) =>
      ring === 0 ? first : first + 1 + (ring - 1) * around + (index % around);
    const face = (a: number, b: number, c: number) => faces.push(a, ...(side === OUTWARDS ? [b, c] : [c, b]));
    for (let ring = 0; ring < RINGS; ring++) {
      for (let index = 0; index < around; index++) {
        if (ring > 0) face(at(ring, index), at(ring + 1, index), at(ring, index + 1));
        face(at(ring, index + 1), at(ring + 1, index), at(ring + 1, index + 1));
      }
    }
  }
  const pillow = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(points, 3));
  pillow.setIndex(faces);
  return intoShards(pillow.toNonIndexed());
}

/** Every face told which shard it breaks off with: the shard's middle (`aShard`) and the axis it tumbles round (`aSpin`). */
function intoShards(geometry: BufferGeometry): BufferGeometry {
  const position = geometry.getAttribute("position");
  const middles = Array.from({ length: SHARDS }, (_, index) => {
    const at = new Vector3().fromBufferAttribute(position, Math.floor(((index + 0.5) / SHARDS) * position.count));
    return at.multiplyScalar(0.85);
  });
  const shard: number[] = [];
  const spin: number[] = [];
  const face = new Vector3();
  const corner = new Vector3();
  for (let first = 0; first < position.count; first += 3) {
    face.set(0, 0, 0);
    for (let index = 0; index < 3; index++) face.add(corner.fromBufferAttribute(position, first + index));
    face.divideScalar(3);
    const nearest = middles.reduce((best, middle) =>
      middle.distanceToSquared(face) < best.distanceToSquared(face) ? middle : best,
    );
    const turn = middles.indexOf(nearest) * 2.399;
    for (let index = 0; index < 3; index++) {
      shard.push(...nearest.toArray());
      spin.push(Math.cos(turn) * 0.8, Math.sin(turn) * 0.8, 0.6);
    }
  }
  geometry.setAttribute("aShard", new Float32BufferAttribute(shard, 3));
  geometry.setAttribute("aSpin", new Float32BufferAttribute(spin, 3));
  return geometry;
}
