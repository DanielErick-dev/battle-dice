import { BufferGeometry, Float32BufferAttribute } from "three";
import { TILE_GAP, TILE_HEIGHT } from "@/features/shared/board/boardLayout";
import type { SlabOutline } from "@/features/shared/board/slab";

/** Heights over the tile's top: a thin layer on the walkway, heaped over the kerbs, down to the ground outside. */
export const SNOW_CENTRE = 0.06;
export const SNOW_RIDGE = 0.42;
const SNOW_GROUND = -TILE_HEIGHT - 0.02;
/** Across the way, as shares of the slab's width: where the kerb heap peaks, and how far the snow spills past it. */
const RIDGE_AT = 0.08;
const RIDGE_FADE = 0.24;
const SPILL = 0.24;
/** Along the way the snow runs to the midpoint with the next tile, then dips to the ground over this share. */
const END_TAPER = 0.14;
const COLUMNS = 22;
const ROWS = 14;
const TAPER_ROWS = 3;
const LUMPS = 0.025;
const UV_SCALE = 0.35;

type Corner = readonly [number, number];

/** A seamless snow blanket over a road slab in the tile's frame, y = 0 on its top (see the characters README). */
export function snowBlanket(outline: SlabOutline, origin: readonly [number, number], thickness = 1): BufferGeometry {
  const [backRight, frontRight, frontLeft, backLeft] = outline as readonly Corner[];
  if (!backRight || !frontRight || !frontLeft || !backLeft) return new BufferGeometry();
  const alongLength = Math.hypot(
    (frontRight[0] + frontLeft[0] - backRight[0] - backLeft[0]) / 2,
    (frontRight[1] + frontLeft[1] - backRight[1] - backLeft[1]) / 2,
  );
  const reach = TILE_GAP / 2 / (alongLength || 1);

  const across: number[] = [];
  for (let column = 0; column <= COLUMNS; column++) across.push(-SPILL + ((1 + 2 * SPILL) * column) / COLUMNS);
  const along: number[] = [];
  for (let row = TAPER_ROWS; row > 0; row--) along.push(-reach - (END_TAPER * row) / TAPER_ROWS);
  for (let row = 0; row <= ROWS; row++) along.push(-reach + ((1 + 2 * reach) * row) / ROWS);
  for (let row = 1; row <= TAPER_ROWS; row++) along.push(1 + reach + (END_TAPER * row) / TAPER_ROWS);

  const positions: number[] = [];
  const uvs: number[] = [];
  for (const a of along) {
    const ends = a < -reach ? (a + reach) / -END_TAPER : a > 1 + reach ? (a - 1 - reach) / END_TAPER : 0;
    for (const c of across) {
      const x = bilinear(backRight[0], backLeft[0], frontRight[0], frontLeft[0], c, a);
      const z = bilinear(backRight[1], backLeft[1], frontRight[1], frontLeft[1], c, a);
      const [wx, wz] = [x + origin[0], z + origin[1]];
      const lump = (valueNoise(wx * 1.7, wz * 1.7) - 0.5) * 2 * LUMPS;
      const top = profile(Math.min(c, 1 - c)) + lump;
      // Melting sinks only what lies over the slab, so the walkway keeps a thin layer instead of sinking into the stone.
      const melted = top > 0 ? top * thickness : top;
      const height = SNOW_GROUND + (melted - SNOW_GROUND) * (1 - smooth(ends));
      positions.push(x, height, z);
      uvs.push(wx * UV_SCALE, wz * UV_SCALE);
    }
  }
  const indices: number[] = [];
  const width = across.length;
  for (let row = 0; row < along.length - 1; row++) {
    for (let column = 0; column < width - 1; column++) {
      const corner = row * width + column;
      indices.push(corner, corner + width, corner + 1, corner + 1, corner + width, corner + width + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  // Faces wound for the slab's corner order; whichever way that turns, the snow should face up.
  if (facesDown(geometry)) geometry.setIndex(flipped(indices));
  geometry.computeVertexNormals();
  return geometry;
}

/** Height over the tile's top by how far in from the nearer side (shares of the width; negative outside it). */
export function profile(fromSide: number): number {
  if (fromSide >= RIDGE_AT) return SNOW_RIDGE + (SNOW_CENTRE - SNOW_RIDGE) * smooth((fromSide - RIDGE_AT) / RIDGE_FADE);
  return SNOW_GROUND + (SNOW_RIDGE - SNOW_GROUND) * smooth((fromSide + SPILL) / SPILL);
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
