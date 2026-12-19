import type { RealmKind } from "@/game/domain/types";
import type { Vec3 } from "./boardLayout";
import { TILE_PITCH } from "./tileSize";

interface RealmShape {
  /** How far it swings off its way to the camera at most (radians), and over what length it swings there and back. */
  swing: number;
  wave: number;
  /** Height of the first tile and of the last. */
  from: number;
  to: number;
}

/** Hell winds down in tight switchbacks to just over the lava; heaven climbs through the clouds in one broad S. */
const SHAPES: Readonly<Record<RealmKind, RealmShape>> = {
  infernal: { swing: 1.3, wave: 27, from: 2.1, to: 0.5 },
  celestial: { swing: 1.12, wave: 46, from: 1.7, to: 3.8 },
};

/** Distance between consecutive tiles, along the way: still within one running step (see MAX_RUN_DISTANCE). */
const SPACING = TILE_PITCH * 1.18;
/** Half the width of a realm's slabs, broader than the road's. */
export const REALM_SLAB_HALF_WIDTH = { infernal: 1.4, celestial: 1.55 } as const;
const STEPS_PER_TILE = 40;

/** A realm track's tiles, far to near and centred on the origin: a meander, its heading swinging like a pendulum. */
export function realmPath(realm: RealmKind, count: number): Vec3[] {
  const { swing, wave, from, to } = SHAPES[realm];
  const step = SPACING / STEPS_PER_TILE;
  const tiles: Vec3[] = [];
  let [x, z] = [0, 0];
  for (let index = 0; index < count; index++) {
    tiles.push([x, from + (to - from) * (index / Math.max(1, count - 1)), z]);
    for (let part = 0; part < STEPS_PER_TILE; part++) {
      const along = index * SPACING + (part + 0.5) * step;
      const heading = swing * Math.sin((along / wave) * Math.PI * 2);
      x += Math.sin(heading) * step;
      z += Math.cos(heading) * step;
    }
  }
  const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
  const [cx, cz] = [middle(tiles.map(([tx]) => tx)), middle(tiles.map(([, , tz]) => tz))];
  return tiles.map(([tx, y, tz]) => [tx - cx, y, tz - cz]);
}
