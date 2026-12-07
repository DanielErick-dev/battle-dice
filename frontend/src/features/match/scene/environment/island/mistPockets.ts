import { smoothstepBetween } from "@/features/characters/shared/easing";
import { groundAt, RIVER_HALF_WIDTH, riverDistance, trailDistance, TRAIL_EARTH, type IslandShape } from "./terrain";

/** Cells across the mist map, and how many cells round each one its neighbourhood's mean height is taken from. */
const SIZE = 64;
const REACH = 3;
/** A hollow this much lower than its neighbourhood holds the mist full. */
const HOLLOW_DEPTH = 0.6;
/** Mist over the stream and this far up its banks. */
const RIVER_BANKS = 3.5;
/** Hollows by the trail stay clear (the board must read), filling up from this far off its middle. */
const TRAIL_CLEAR = { from: TRAIL_EARTH + 0.5, to: TRAIL_EARTH + 3 };

/** Where low mist pools on the island, 0 to 255 per cell over `bounds` (min x, min z, width, depth): hollows and the stream. */
export function mistPockets(shape: IslandShape): {
  cells: Uint8Array;
  size: number;
  bounds: [number, number, number, number];
} {
  const [width, depth] = [shape.halfWidth * 2.3, shape.halfDepth * 2.3];
  const bounds: [number, number, number, number] = [-width / 2, shape.centerZ - depth / 2, width, depth];
  const at = (cell: number, axis: 0 | 1) => bounds[axis] + ((cell + 0.5) / SIZE) * bounds[axis + 2]!;
  const heights = new Float32Array(SIZE * SIZE);
  for (let row = 0; row < SIZE; row++) {
    for (let column = 0; column < SIZE; column++)
      heights[row * SIZE + column] = groundAt(shape, at(column, 0), at(row, 1)).height;
  }
  const cells = new Uint8Array(SIZE * SIZE);
  for (let row = 0; row < SIZE; row++) {
    for (let column = 0; column < SIZE; column++) {
      let [sum, count] = [0, 0];
      for (let r = Math.max(0, row - REACH); r <= Math.min(SIZE - 1, row + REACH); r++) {
        for (let c = Math.max(0, column - REACH); c <= Math.min(SIZE - 1, column + REACH); c++) {
          sum += heights[r * SIZE + c]!;
          count++;
        }
      }
      const [x, z] = [at(column, 0), at(row, 1)];
      const hollow = Math.max(0, Math.min(1, (sum / count - heights[row * SIZE + column]!) / HOLLOW_DEPTH));
      const clear = smoothstepBetween(TRAIL_CLEAR.from, TRAIL_CLEAR.to, trailDistance(shape, x, z));
      const river =
        1 - smoothstepBetween(RIVER_HALF_WIDTH * 0.5, RIVER_HALF_WIDTH + RIVER_BANKS, riverDistance(shape, x, z));
      cells[row * SIZE + column] = Math.round(255 * Math.max(hollow * clear, river));
    }
  }
  return { cells, size: SIZE, bounds };
}
