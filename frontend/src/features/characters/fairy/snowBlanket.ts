import { BufferGeometry, Float32BufferAttribute } from "three";
import { TILE_GAP, TILE_HEIGHT } from "@/features/shared/board/boardLayout";
import type { SlabOutline } from "@/features/shared/board/slab";

/** Depth of the snow over the tile's top: trodden thin along the way, blown up against the kerbs. */
export const SNOW_CENTRE = 0.05;
export const SNOW_RIDGE = 0.17;
/** Down to the ground beside the slab. */
const SNOW_GROUND = -TILE_HEIGHT - 0.01;
/** Metres in from the slab's side where the snow is deepest, and how far past the side it thins out to nothing. */
const RIDGE_AT = 0.3;
const RIDGE_FADE = 0.55;
export const SPILL = 0.85;
/** The same past the slab's two ends, over the next tiles. */
const END_SPILL = 0.6;
const COLUMNS = 34;
const ROWS = 30;
/** Low heaps over what the snow buried, in the tile's own axes. */
const HEAPS = [
  { x: -0.35, z: 0.1, radius: 0.55, height: 0.1 },
  { x: 0.42, z: -0.25, radius: 0.48, height: 0.12 },
  { x: 0.1, z: 0.5, radius: 0.4, height: 0.07 },
] as const;

type Corner = readonly [number, number];

/**
 * Snow settled over a road slab, in the tile's frame, y = 0 on its top (see the characters README). `aDepth` is how deep
 * it lies there (0 where it runs out: the material frays that edge, see snowMaterial).
 */
export function snowBlanket(outline: SlabOutline, origin: readonly [number, number], thickness = 1): BufferGeometry {
  const [backRight, frontRight, frontLeft, backLeft] = outline as readonly Corner[];
  if (!backRight || !frontRight || !frontLeft || !backLeft) return new BufferGeometry();
  const length = (from: Corner, to: Corner) => Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  const wide = (length(backRight, backLeft) + length(frontRight, frontLeft)) / 2;
  const long = (length(backRight, frontRight) + length(backLeft, frontLeft)) / 2;
  const [outAcross, outAlong] = [SPILL / wide, (TILE_GAP / 2 + END_SPILL) / long];

  const positions: number[] = [];
  const depths: number[] = [];
  for (let row = 0; row <= ROWS; row++) {
    const a = -outAlong + ((1 + 2 * outAlong) * row) / ROWS;
    for (let column = 0; column <= COLUMNS; column++) {
      const c = -outAcross + ((1 + 2 * outAcross) * column) / COLUMNS;
      const x = bilinear(backRight[0], backLeft[0], frontRight[0], frontLeft[0], c, a);
      const z = bilinear(backRight[1], backLeft[1], frontRight[1], frontLeft[1], c, a);
      const [wx, wz] = [x + origin[0], z + origin[1]];
      const side = Math.min(c, 1 - c) * wide;
      const end = Math.min(a, 1 - a) * long + TILE_GAP / 2;
      const depth = snowDepth(side, end, wx, wz) + heapAt(x, z) * smooth(side / 0.4);
      // Off the slab's side the snow lies on the ground, not in the air.
      const under = SNOW_GROUND * smooth((-side + 0.12) / 0.55);
      positions.push(x, under + Math.max(depth * thickness, -0.02), z);
      depths.push(depth * thickness);
    }
  }
  const indices: number[] = [];
  const width = COLUMNS + 1;
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const corner = row * width + column;
      indices.push(corner, corner + width, corner + 1, corner + 1, corner + width, corner + width + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aDepth", new Float32BufferAttribute(depths, 1));
  geometry.setIndex(indices);
  // Faces wound for the slab's corner order; whichever way that turns, the snow should face up.
  if (facesDown(geometry)) geometry.setIndex(flipped(indices));
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * How deep it lies `side` metres in from the slab's nearer side and `end` metres in from the seam with the next tile
 * (both negative outside): the wind's drifts come from the spot in the world, so neighbours' snow runs on.
 */
export function snowDepth(side: number, end: number, wx: number, wz: number): number {
  const drift =
    valueNoise(wx * 1.1 + 5, wz * 1.1) * 0.6 +
    valueNoise(wx * 2.7, wz * 2.7 + 9) * 0.3 +
    valueNoise(wx * 6.1, wz * 6.1) * 0.1;
  const bank =
    side >= RIDGE_AT
      ? SNOW_CENTRE + (SNOW_RIDGE - SNOW_CENTRE) * (1 - smooth((side - RIDGE_AT) / RIDGE_FADE))
      : SNOW_RIDGE * smooth((side + SPILL) / (RIDGE_AT + SPILL));
  const lying = bank * (0.35 + 1.3 * drift);
  // It runs out unevenly: the drifts decide how far each stretch of the rim reaches.
  const thinning = (at: number, over: number) => 1 - smooth((-at - over * ((drift - 0.5) * 3 - 0.1)) / (over * 0.5));
  const cover = Math.min(thinning(side, SPILL), thinning(end, END_SPILL));
  return lying * cover - 0.02 * (1 - cover);
}

function heapAt(x: number, z: number): number {
  let height = 0;
  for (const heap of HEAPS) {
    const away = Math.hypot(x - heap.x, z - heap.z) / heap.radius;
    if (away < 1) height += heap.height * (1 - away * away) ** 2;
  }
  return height;
}

function bilinear(backRight: number, backLeft: number, frontRight: number, frontLeft: number, c: number, a: number) {
  const back = backRight + (backLeft - backRight) * c;
  const front = frontRight + (frontLeft - frontRight) * c;
  return back + (front - back) * a;
}

function smooth(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

function hash(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function valueNoise(x: number, z: number): number {
  const [ix, iz] = [Math.floor(x), Math.floor(z)];
  const [fx, fz] = [smooth(x - ix), smooth(z - iz)];
  const top = hash(ix, iz) + (hash(ix + 1, iz) - hash(ix, iz)) * fx;
  const bottom = hash(ix, iz + 1) + (hash(ix + 1, iz + 1) - hash(ix, iz + 1)) * fx;
  return top + (bottom - top) * fz;
}

function facesDown(geometry: BufferGeometry): boolean {
  const index = geometry.getIndex();
  const position = geometry.getAttribute("position");
  if (!index || index.count < 3) return false;
  const [a, b, c] = [index.getX(0), index.getX(1), index.getX(2)];
  const [ux, uz] = [position.getX(b) - position.getX(a), position.getZ(b) - position.getZ(a)];
  const [vx, vz] = [position.getX(c) - position.getX(a), position.getZ(c) - position.getZ(a)];
  // y of the face normal (u × v).
  return uz * vx - ux * vz < 0;
}

function flipped(indices: readonly number[]): number[] {
  const result = [...indices];
  for (let index = 0; index < result.length; index += 3)
    [result[index + 1], result[index + 2]] = [result[index + 2]!, result[index + 1]!];
  return result;
}
