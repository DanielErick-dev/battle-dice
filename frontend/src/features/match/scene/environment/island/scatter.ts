import { seededRandom } from "@/game/domain/core/random";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import type { Placed } from "../shared/Instances";
import { hidesTiles, TRAIL_GROUND, type Blocker } from "../shared/trailPlan";
import {
  groundAt,
  RIVER_HALF_WIDTH,
  riverDistance,
  riverX,
  trailDistance,
  TRAIL_EARTH,
  WATER_LEVEL,
  type IslandShape,
} from "./terrain";
import { itemAt } from "@/features/shared/collections/items";
import type { LampPool } from "../shared/lampGlow";
import { clump, grassGrows, MEADOW_GROWTH } from "./clusters";

/** A lamp post by the trail every this many tiles, and a bench every this many. */
const LANTERN_EVERY = 4;
const BENCH_STEP = 9;

/** Big pines, at most: each a heavy model, so the woods stay light. */
const MAX_PINES = 90;

/**
 * Pines and rocky knolls full size, only where no tile hides behind them (the camera looks from the
 * front); bushes in their place between the rows; boulders and tufts. The same every time for a board.
 */
export function scatterProps(shape: IslandShape, trail: readonly Vec3[], blockers: readonly Blocker[]) {
  const random = seededRandom(31);
  const trees: Placed[] = [];
  const groves: Placed[] = [];
  const bushes: Placed[] = [];
  const rocks: Placed[] = [];
  const tufts: Placed[] = [];
  const edges: Placed[] = [];
  const area = shape.halfWidth * shape.halfDepth * 4;
  // How far from the stream, the houses, walls and fields; the trail's own room apart.
  const offTrail = (x: number, z: number) =>
    Math.min(
      riverDistance(shape, x, z) - RIVER_HALF_WIDTH - 0.8,
      ...blockers.map((blocker) => Math.hypot(blocker.x - x, blocker.z - z) - blocker.radius),
    );
  const spot = () => {
    const x = (random() * 2 - 1) * shape.halfWidth;
    const z = shape.centerZ + (random() * 2 - 1) * shape.halfDepth;
    const { height, cover } = groundAt(shape, x, z);
    const trail = trailDistance(shape, x, z) - TRAIL_EARTH;
    const others = offTrail(x, z);
    return { x, z, height, cover, clear: Math.min(trail, others), trail, others };
  };
  const placed = (x: number, y: number, z: number, size: number): Placed => ({
    x,
    y,
    z,
    size,
    turn: random() * Math.PI * 2,
    tilt: 0,
  });

  for (let attempt = Math.round(area * 0.6); attempt > 0; attempt--) {
    const { x, z, height, cover, clear } = spot();
    if (clear < 0.6 || cover === "sand" || cover === "snow" || cover === "earth" || cover === "bank") continue;
    const roll = random();
    const item = placed(x, height - 0.05, z, 0.7 + random() * 0.7);
    if (cover === "rock") {
      if (roll < 0.25) rocks.push({ ...item, size: item.size * 1.6 });
      continue;
    }
    if (roll < 0.55) {
      const tall = 5.5 + random() * 3;
      const grove = roll < 0.06;
      const size = grove ? tall * 0.75 : tall;
      // Its crown spreads about a third of its height each way.
      const spread = size * (grove ? 0.5 : 0.35);
      if (clear > spread && !hidesTiles(trail, x, z, size, spread) && (grove || trees.length < MAX_PINES)) {
        (grove ? groves : trees).push({ ...item, size });
      } else if (clear > 0.8) bushes.push({ ...item, size: 0.5 + random() * 0.5 });
    } else if (roll < 0.63) rocks.push({ ...item, tilt: random() * 0.6 });
  }
  // Grass in tufts everywhere green, right up to the trail's edge: thick in the meadows, in patches elsewhere.
  for (let attempt = Math.min(5000, Math.round(area * 2.2)); attempt > 0; attempt--) {
    const { x, z, height, cover, clear, trail, others } = spot();
    if (clear < -0.25 || (cover !== "grass" && cover !== "meadow")) continue;
    const tuft = placed(x, height, z, 0.6 + random() * 0.8);
    if (cover === "grass" && !grassGrows(x, z)) continue;
    tufts.push(cover === "meadow" ? { ...tuft, size: tuft.size * MEADOW_GROWTH } : tuft);
    // Tall grass where the green meets a bank, a house or bare rock and sand, never on the trail's edge.
    if (trail > EDGE_TRAIL_ROOM && (others < EDGE_REACH || bareBeside(shape, x, z, tuft.turn))) edges.push(tuft);
  }
  // A second, separate seed: gathering the patches never moves anything placed above.
  const gather = seededRandom(37);
  const freeGround = (x: number, z: number) => {
    const { height, cover } = groundAt(shape, x, z);
    const room = Math.min(trailDistance(shape, x, z) - TRAIL_EARTH, offTrail(x, z));
    return room > 0.8 && (cover === "grass" || cover === "meadow") ? height - 0.05 : null;
  };
  return {
    trees,
    groves,
    bushes: clump(bushes, gather, freeGround),
    rocks: clump(rocks, gather, freeGround),
    tufts,
    edges,
  };
}

/** Tall grass keeps this far off the trail's earth, and gathers within this of a bank, a house or a wall. */
const EDGE_TRAIL_ROOM = 1.4;
const EDGE_REACH = 0.9;

/** Whether bare ground (sand, rock, a bank, paving) lies a step from a point, in a direction fixed by `turn`. */
function bareBeside(shape: IslandShape, x: number, z: number, turn: number): boolean {
  const { cover } = groundAt(shape, x + Math.cos(turn) * 1.1, z + Math.sin(turn) * 1.1);
  return cover !== "grass" && cover !== "meadow" && cover !== "earth";
}

/** How far from the trail's middle a lamp post stands: on the road's edge, just past the slabs' kerbs. */
const KERB_OFFSET = 1.75;
/** How far its lamp hangs out over the road on the post's arm (see Furniture LAMP_AT). */
export const LAMP_REACH = 0.29;
/** A post keeps this far from every other stretch of the winding trail, so it never stands on the next row. */
const POST_CLEARANCE = 2.3;

/** A lamp post: where it stands, which way it turns (its arm out over the road), and where its light falls. */
export interface LanternSpot {
  at: Vec3;
  turn: number;
  pool: LampPool;
}

/**
 * Lamp posts every LANTERN_EVERY tiles along the road's edge, like a lit road someone laid: on its far side
 * from the camera where there's room, so they never stand between the camera and the slabs; none over the stream.
 */
export function lanternSpots(trail: readonly Vec3[], shape: IslandShape): LanternSpot[] {
  const spots: LanternSpot[] = [];
  for (let index = 2; index < trail.length - 1; index += LANTERN_EVERY) {
    const [x, , z] = itemAt(trail, index);
    const [px, , pz] = itemAt(trail, index - 1);
    const [nx, , nz] = itemAt(trail, index + 1);
    const [dx, dz] = [nx - px, nz - pz];
    const length = Math.hypot(dx, dz) || 1;
    const [ox, oz] = [-dz / length, dx / length];
    const sides = [1, -1]
      .map((side) => ({ side, sx: x + ox * side * KERB_OFFSET, sz: z + oz * side * KERB_OFFSET }))
      .sort((a, b) => a.sz - b.sz);
    const free = sides.find(
      ({ sx, sz }) =>
        riverDistance(shape, sx, sz) > RIVER_HALF_WIDTH + 1 &&
        trail.every(
          ([tx, , tz], other) => Math.abs(other - index) <= 2 || Math.hypot(tx - sx, tz - sz) > POST_CLEARANCE,
        ),
    );
    if (!free) continue;
    // From the post towards the road's middle: the arm and its lamp reach that way.
    const [tx, tz] = [-ox * free.side, -oz * free.side];
    spots.push({
      at: [free.sx, TRAIL_GROUND, free.sz],
      turn: Math.atan2(tz, -tx),
      pool: {
        x: free.sx + tx * (LAMP_REACH + 0.35),
        z: free.sz + tz * (LAMP_REACH + 0.35),
        along: Math.atan2(dz, dx),
      },
    });
  }
  return spots;
}

/** How far a bench keeps from every tile centre (tiles are 2 wide, plus room for a figure beside them). */
const BENCH_CLEARANCE = 2.9;

/** Benches set back from the trail, facing it, never on the road. */
export function benchSpots(trail: readonly Vec3[], shape: IslandShape, every: number): { at: Vec3; turn: number }[] {
  const benches: { at: Vec3; turn: number }[] = [];
  for (let index = 4 + BENCH_STEP; index < trail.length - 1; index += BENCH_STEP * every) {
    const [x, , z] = itemAt(trail, index);
    const [nx, , nz] = itemAt(trail, index + 1);
    const [dx, dz] = [nx - x, nz - z];
    const length = Math.hypot(dx, dz) || 1;
    const side = index % 2 === 0 ? 1 : -1;
    const [ox, oz] = [(-dz / length) * side, (dx / length) * side];
    // A step along the trail too, so it sits beside the lantern rather than behind it.
    const at: Vec3 = [x + ox * 3.6 + (dx / length) * 1.2, TRAIL_GROUND, z + oz * 3.6 + (dz / length) * 1.2];
    // The trail winds: a bench clear of this stretch can still sit on the next bend.
    const clear = trail.every(([tx, , tz]) => Math.hypot(tx - at[0], tz - at[2]) > BENCH_CLEARANCE);
    if (clear && riverDistance(shape, at[0], at[2]) > RIVER_HALF_WIDTH + 1.5)
      benches.push({ at, turn: Math.atan2(-ox, -oz) });
  }
  return benches;
}

/** One stretch of the trail over the stream: the tiles' centres it runs between. */
export interface BridgeSpan {
  from: Vec3;
  to: Vec3;
}

/** Every step of the trail that crosses the stream, and the ones onto and off it. */
export function bridgeSpans(trail: readonly Vec3[], shape: IslandShape): BridgeSpan[] {
  return trail.slice(1).flatMap((to, index) => {
    const from = itemAt(trail, index);
    const middle = riverDistance(shape, (from[0] + to[0]) / 2, (from[2] + to[2]) / 2);
    return middle < RIVER_HALF_WIDTH + 1.3 ? [{ from, to }] : [];
  });
}

/** Stones in the stream: one every this far down it at most, off its middle by up to the share of its half-width. */
const STONE_STEP = 2.4;
const STONE_OFFSET = 0.65;
/** Stones keep this far from the trail, so none sits under a bridge. */
const STONE_TRAIL_ROOM = 2.2;

/** Rocks standing in the stream for the water to break round, the same every time for a board. */
export function riverStones(shape: IslandShape): { x: number; z: number; size: number }[] {
  const random = seededRandom(43);
  const stones: { x: number; z: number; size: number }[] = [];
  const [fromZ, toZ] = [shape.backZ - 4, shape.centerZ + shape.halfDepth * 0.9];
  for (let z = fromZ; z < toZ; z += STONE_STEP * (0.7 + random() * 0.6)) {
    const x = riverX(shape, z) + (random() * 2 - 1) * RIVER_HALF_WIDTH * STONE_OFFSET;
    const size = 0.35 + random() * 0.35;
    if (random() < 0.25 || trailDistance(shape, x, z) < STONE_TRAIL_ROOM) continue;
    if (groundAt(shape, x, z).height > WATER_LEVEL - 0.15) continue;
    stones.push({ x, z, size });
  }
  return stones;
}

/** Bridge pillars reach from the stream bed to the deck: where they stand (either side of each tile) and their foot. */
export function bridgePillars(
  spans: readonly BridgeSpan[],
  shape: IslandShape,
): { x: number; z: number; foot: number }[] {
  const seen = new Set<string>();
  return spans.flatMap(({ from, to }) => {
    const [dx, dz] = [to[0] - from[0], to[2] - from[2]];
    const length = Math.hypot(dx, dz) || 1;
    return [from, to].flatMap((point) =>
      [-1, 1].flatMap((side) => {
        const [x, z] = [
          point[0] + (dz / length) * PILLAR_OFFSET * side,
          point[2] - (dx / length) * PILLAR_OFFSET * side,
        ];
        const key = `${x.toFixed(2)},${z.toFixed(2)}`;
        const foot = groundAt(shape, x, z).height;
        if (seen.has(key) || foot > WATER_LEVEL) return [];
        seen.add(key);
        return [{ x, z, foot }];
      }),
    );
  });
}

/** Pillars stand just inside the deck's edge (its posts are at 1.05). */
const PILLAR_OFFSET = 0.9;
