import { BufferGeometry, Float32BufferAttribute } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { noise } from "../../environment/island/terrainNoise";
import { REALM_REACH, type Vec3 } from "@/features/shared/board/boardLayout";
import { smoothstepBetween } from "@/features/characters/shared/easing";
import { hidesTile, nearestPoint, type LinePoint } from "./centreLine";

/** The land's foot, under the surface of the lava. */
const FOOT = -1.9;
/** Grid of the land, in world units. */
const CELL = 0.22;
/** Flat this far from the middle of the track; broken ground past it. */
const FLAT = 1.75;

/** A runnel of lava follows the way on either side, this far from its middle: past the slabs, before the fires. */
export const RUNNEL = 1.86;
const RUNNEL_DEPTH = 0.2;

/** Height of hell's land at a spot: level along the track, broken past it, then a cliff into the lava. */
export function hellHeight(line: readonly LinePoint[], x: number, z: number): number {
  let nearest = Infinity;
  let [height, weight] = [0, 0];
  for (const point of line) {
    const distance = Math.hypot(point.x - x, point.z - z);
    nearest = Math.min(nearest, distance);
    // Between two bends at different heights the land slopes from one to the other.
    const share = 1 / (0.05 + distance ** 4);
    height += point.y * share;
    weight += share;
  }
  const broken =
    noise(x * 0.9 + 17, z * 0.9) * 0.6 + noise(x * 2.3, z * 2.3 + 5) * 0.3 + noise(x * 5.1 + 3, z * 5.1) * 0.1;
  const rubble = (broken - 0.42) * 1.1 * smoothstepBetween(FLAT, FLAT + 1.1, nearest);
  const runnel = RUNNEL_DEPTH * (1 - smoothstepBetween(0.08, 0.36, Math.abs(nearest - RUNNEL)));
  // Ragged at two sizes: wide bays, and buttresses standing out between gullies.
  const edge =
    REALM_REACH - 0.9 + (noise(x * 0.5, z * 0.5 + 31) - 0.5) * 1.6 + (noise(x * 1.7 + 8, z * 1.7) - 0.5) * 0.8;
  const land = height / weight + rubble - runnel;
  const fall = smoothstepBetween(edge, edge + 1.1, nearest);
  // Broken into ledges on the way down, as layered lava is.
  const ledges = (Math.floor(fall * 4) + smoothstepBetween(0.35, 1, (fall * 4) % 1)) / 4;
  return land + (FOOT - land) * (fall * 0.45 + ledges * 0.55);
}

/** A grid over everything within `room` of the line: each corner set by `corner`, squares with none kept left out. */
function gridOver(
  line: readonly LinePoint[],
  { room, cell }: { room: number; cell: number },
  corner: (column: number, row: number, x: number, z: number) => { at: Vec3; kept: boolean },
): { positions: number[]; indices: number[] } {
  const xs = line.map(({ x }) => x);
  const zs = line.map(({ z }) => z);
  const [minX, minZ] = [Math.min(...xs) - room, Math.min(...zs) - room];
  const columns = Math.ceil((Math.max(...xs) + room - minX) / cell);
  const rows = Math.ceil((Math.max(...zs) + room - minZ) / cell);
  const positions: number[] = [];
  const kept: boolean[] = [];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const spot = corner(column, row, minX + column * cell, minZ + row * cell);
      positions.push(...spot.at);
      kept.push(spot.kept);
    }
  }
  const indices: number[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const a = row * (columns + 1) + column;
      const [b, c, d] = [a + 1, a + columns + 1, a + columns + 2];
      if (kept[a] || kept[b] || kept[c]) indices.push(a, c, b);
      if (kept[b] || kept[c] || kept[d]) indices.push(b, c, d);
    }
  }
  return { positions, indices };
}

/** Where the ground is split between one tile and the next: the middle of the gap, and the way forward there. */
export function hellSplits(positions: readonly Vec3[]): { x: number; z: number; wayX: number; wayZ: number }[] {
  return positions.slice(1).map(([x, , z], index) => {
    const [fromX, , fromZ] = positions[index]!;
    const length = Math.hypot(x - fromX, z - fromZ) || 1;
    return { x: (x + fromX) / 2, z: (z + fromZ) / 2, wayX: (x - fromX) / length, wayZ: (z - fromZ) / length };
  });
}

/**
 * The whole land as one mesh, what lies at its foot left out; `light` is how firelit each spot is (`aFirelight`).
 * `aWay` places each spot for the lava along the way: how far from its middle, how far past the nearest split, and 1.
 */
export function hellLand(
  line: readonly LinePoint[],
  positions: readonly Vec3[] = [],
  light?: (x: number, z: number) => number,
): BufferGeometry {
  const lit: number[] = [];
  const way: number[] = [];
  const splits = hellSplits(positions);
  const { positions: corners, indices } = gridOver(
    line,
    { room: REALM_REACH + 1.8, cell: CELL },
    (column, row, gridX, gridZ) => {
      // Off the grid a little, so the cliffs don't step along it.
      const x = gridX + (noise(column * 1.7, row * 1.3) - 0.5) * 0.7 * CELL;
      const z = gridZ + (noise(column * 1.1 + 50, row * 1.9) - 0.5) * 0.7 * CELL;
      const height = hellHeight(line, x, z);
      lit.push(light?.(x, z) ?? 0);
      let past = { off: Infinity, along: Infinity };
      for (const split of splits) {
        const off = Math.hypot(x - split.x, z - split.z);
        if (off < past.off) past = { off, along: (x - split.x) * split.wayX + (z - split.z) * split.wayZ };
      }
      way.push(nearestPoint(line, x, z).distance, Number.isFinite(past.along) ? past.along : 9, 1);
      return { at: [x, height, z], kept: height > FOOT + 0.01 };
    },
  );
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(corners, 3));
  geometry.setAttribute("aFirelight", new Float32BufferAttribute(lit, 1));
  geometry.setAttribute("aWay", new Float32BufferAttribute(way, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** The lake's surface: over the sea's swells, under the land. */
const LAKE_LEVEL = -0.68;
/** How far from the middle of the track the lava spreads. */
export const LAKE_REACH = 8;

/** The lava round the land, flat; each corner knows how far it lies from the track (`aShore`). */
export function lavaLake(line: readonly LinePoint[]): BufferGeometry {
  const shore: number[] = [];
  const { positions, indices } = gridOver(line, { room: LAKE_REACH + 1, cell: 1 }, (_, __, x, z) => {
    const { distance } = nearestPoint(line, x, z);
    shore.push(distance);
    return { at: [x, LAKE_LEVEL, z], kept: distance < LAKE_REACH };
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aShore", new Float32BufferAttribute(shore, 1));
  geometry.setIndex(indices);
  return geometry;
}

/** A spike of rock: where its foot stands, how tall and how wide it is, its turn and its lean. */
export interface Spire {
  x: number;
  y: number;
  z: number;
  height: number;
  radius: number;
  turn: number;
  lean: number;
}

const CLUSTER_TRIES = 500;
const CLUSTERS = 22;
/** Out in the lava, rocks stand no further than this from the track. */
const ROCKS_REACH = 6;

/** Clumps of rock spikes on the land's edge and out of the lava, towering at the back; none hides a tile. */
export function hellSpires(line: readonly LinePoint[], positions: readonly Vec3[]): Spire[] {
  const random = seededRandom(666);
  const xs = line.map(({ x }) => x);
  const zs = line.map(({ z }) => z);
  const [minX, maxX] = [Math.min(...xs) - ROCKS_REACH, Math.max(...xs) + ROCKS_REACH];
  const [minZ, maxZ] = [Math.min(...zs) - ROCKS_REACH, Math.max(...zs) + 3];
  const clusters: { x: number; z: number }[] = [];
  const spires: Spire[] = [];
  for (let attempt = 0; attempt < CLUSTER_TRIES && clusters.length < CLUSTERS; attempt++) {
    const [x, z] = [minX + random() * (maxX - minX), minZ + random() * (maxZ - minZ)];
    const distance = Math.min(...line.map((point) => Math.hypot(point.x - x, point.z - z)));
    if (distance < 2.6 || distance > ROCKS_REACH) continue;
    if (clusters.some((other) => Math.hypot(other.x - x, other.z - z) < 3.4)) continue;
    // The far wall of hell rises behind where the track begins.
    const back = smoothstepBetween(minZ + 11, minZ + 3, z);
    const tallest = 1.6 + random() * 2.2 + back * 4.5;
    const clump: Spire[] = [];
    const count = 4 + Math.floor(random() * 4);
    for (let index = 0; index < count; index++) {
      // The tallest in the middle, the others leaning out round it.
      const turn = random() * Math.PI * 2;
      const off = index === 0 ? 0 : 0.5 + random() * 0.9 + tallest * 0.08;
      const [sx, sz] = [x + Math.cos(turn) * off, z + Math.sin(turn) * off];
      const ground = hellHeight(line, sx, sz);
      const rise = tallest * (index === 0 ? 1 : 0.25 + random() * 0.4);
      const height = rise + Math.max(0, 0.4 - ground);
      const radius = 0.4 + height * 0.16;
      const spot = { x: sx, z: sz, top: ground - 0.3 + height, radius };
      const clear = line.every((point) => Math.hypot(point.x - sx, point.z - sz) > 1.8 + radius);
      if (!clear || hidesTile(positions, spot)) continue;
      const lean = index === 0 ? (random() - 0.5) * 0.2 : 0.12 + random() * 0.2;
      clump.push({ x: sx, y: ground - 0.3, z: sz, height, radius, turn: Math.PI / 2 - turn, lean });
    }
    if (clump.length < 2) continue;
    clusters.push({ x, z });
    spires.push(...clump);
  }
  return spires;
}
