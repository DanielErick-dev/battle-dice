import {
  BoxGeometry,
  CylinderGeometry,
  LatheGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp01 } from "@/features/characters/shared/easing";
import { noise } from "../../environment/island/terrainNoise";
import { COLUMN_HEIGHT, WALK_HALF_WIDTH } from "./heavenPlan";

/** Where the columns stand either side of the middle of the promenade. */
const COLUMN_AT = WALK_HALF_WIDTH - 0.35;
const TEMPLE_RADIUS = 3;
const TEMPLE_COLUMNS = 10;
const TEMPLE_HEIGHT = 3.6;

/** Same attributes whatever made it, so any of them merge. */
function merged(parts: BufferGeometry[]): BufferGeometry {
  const geometry = mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)));
  parts.forEach((part) => part.dispose());
  return geometry;
}

const FLUTES = 12;

/** A column on its foot: fluted, swelling a little low down, on a ringed base and under a spreading head. */
function column(x: number, z: number, height: number, girth: number): BufferGeometry[] {
  const shaft = new CylinderGeometry(girth, girth, height, FLUTES * 4, 10, true);
  const position = shaft.getAttribute("position");
  for (let index = 0; index < position.count; index++) {
    const [px, pz] = [position.getX(index), position.getZ(index)];
    // Clamped: a hair under 0 would make the power NaN.
    const up = clamp01(position.getY(index) / height + 0.5);
    const flute = Math.abs(Math.cos((Math.atan2(pz, px) * FLUTES) / 2));
    const swell = 1 - 0.18 * up ** 1.8;
    const radius = swell * (1 - 0.09 * Math.sqrt(clamp01(1 - flute)));
    position.setX(index, px * radius);
    position.setZ(index, pz * radius);
  }
  shaft.computeVertexNormals();
  const turned = (profile: [number, number][], y: number) =>
    new LatheGeometry(
      profile.map(([radius, up]) => new Vector2(radius * girth, up * girth)),
      28,
    ).translate(0, y, 0);
  return [
    shaft.translate(0, height / 2, 0),
    new BoxGeometry(girth * 3, 0.1, girth * 3).translate(0, 0.05, 0),
    // Two rounded rings with a hollow between them.
    turned(
      [
        [1.42, 0],
        [1.5, 0.15],
        [1.42, 0.32],
        [1.18, 0.4],
        [1.16, 0.52],
        [1.28, 0.6],
        [1.3, 0.72],
        [1.2, 0.82],
        [0.95, 0.88],
      ],
      0.1,
    ),
    turned(
      [
        [0.8, 0],
        [0.92, 0.08],
        [0.84, 0.16],
        [0.9, 0.3],
        [1.2, 0.62],
        [1.32, 0.8],
      ],
      height - girth * 0.8,
    ),
    new BoxGeometry(girth * 2.9, 0.12, girth * 2.9).translate(0, height + 0.06, 0),
  ].map((part) => part.translate(x, 0, z));
}

/** A turned baluster: a vase on a foot, under a collar. */
export function balusterShape(height: number): BufferGeometry {
  const profile = [
    [0.075, 0],
    [0.075, 0.08],
    [0.04, 0.14],
    [0.085, 0.34],
    [0.07, 0.5],
    [0.032, 0.78],
    [0.06, 0.88],
    [0.065, 1],
  ].map(([radius = 0, up = 0]) => new Vector2(radius, up * height));
  return new LatheGeometry(profile, 10);
}

/** An arch over the promenade, its span along x: the marble of its columns and the gold of its bow. */
export function archShapes(): { marble: BufferGeometry; gold: BufferGeometry } {
  return {
    marble: merged([-COLUMN_AT, COLUMN_AT].flatMap((x) => column(x, 0, COLUMN_HEIGHT, 0.2))),
    gold: merged([
      // Flattened, so it frames the way instead of towering over it.
      new TorusGeometry(COLUMN_AT, 0.09, 8, 40, Math.PI).scale(1, 0.5, 1).translate(0, COLUMN_HEIGHT + 0.14, 0),
      new TorusGeometry(COLUMN_AT - 0.28, 0.045, 6, 40, Math.PI).scale(1, 0.5, 1).translate(0, COLUMN_HEIGHT + 0.14, 0),
      new SphereGeometry(0.2, 14, 10).translate(0, COLUMN_HEIGHT + 0.14 + COLUMN_AT * 0.5 + 0.12, 0),
    ]),
  };
}

/** The round temple the promenade starts from: steps, a ring of columns and a golden dome. */
export function templeShapes(): { marble: BufferGeometry; gold: BufferGeometry } {
  const ring = Array.from({ length: TEMPLE_COLUMNS }, (_, index) => (index / TEMPLE_COLUMNS) * Math.PI * 2);
  const top = TEMPLE_HEIGHT + 0.5;
  return {
    marble: merged([
      new CylinderGeometry(TEMPLE_RADIUS + 1.1, TEMPLE_RADIUS + 1.3, 0.5, 48).translate(0, -0.1, 0),
      new CylinderGeometry(TEMPLE_RADIUS + 0.5, TEMPLE_RADIUS + 0.6, 0.25, 48).translate(0, 0.25, 0),
      ...ring.flatMap((angle) =>
        column(Math.cos(angle) * TEMPLE_RADIUS, Math.sin(angle) * TEMPLE_RADIUS, TEMPLE_HEIGHT - 0.35, 0.22).map(
          (part) => part.translate(0, 0.35, 0),
        ),
      ),
      new CylinderGeometry(TEMPLE_RADIUS + 0.3, TEMPLE_RADIUS + 0.3, 0.26, 64).translate(0, TEMPLE_HEIGHT + 0.17, 0),
      new CylinderGeometry(TEMPLE_RADIUS + 0.52, TEMPLE_RADIUS + 0.42, 0.18, 64).translate(0, TEMPLE_HEIGHT + 0.43, 0),
      ...dentils(),
    ]),
    gold: merged([
      new SphereGeometry(TEMPLE_RADIUS + 0.1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2)
        .scale(1, 0.72, 1)
        .translate(0, top, 0),
      new SphereGeometry(0.28, 14, 10).translate(0, top + TEMPLE_RADIUS * 0.75 + 0.15, 0),
      new TorusGeometry(TEMPLE_RADIUS + 0.42, 0.07, 8, 60).rotateX(Math.PI / 2).translate(0, top, 0),
    ]),
  };
}

/** The row of little blocks under the temple's cornice. */
function dentils(): BufferGeometry[] {
  const count = 56;
  return Array.from({ length: count }, (_, index) =>
    new BoxGeometry(0.1, 0.1, 0.17)
      .translate(TEMPLE_RADIUS + 0.35, TEMPLE_HEIGHT + 0.29, 0)
      .rotateY((index / count) * Math.PI * 2),
  );
}

/** How far behind the first tile the temple's middle stands. */
export const TEMPLE_BEHIND = 7.4;

/** What stands on a floating island: the golden orb on its column, cypresses, or a column long broken. */
export const ISLET_KINDS = ["orb", "cypress", "ruin"] as const;

/** A floating island one unit in radius: torn rock under a round lawn with a marble kerb. */
export function isletShapes() {
  return {
    rock: isletRock(),
    lawn: lawn(),
    orb: {
      marble: merged([kerb(), ...column(0, 0, 0.75, 0.14)]),
      gold: merged([
        new SphereGeometry(0.2, 24, 16).translate(0, 1.1, 0),
        new TorusGeometry(0.33, 0.02, 8, 40).rotateX(1.1).translate(0, 1.1, 0),
      ]),
    },
    cypress: {
      marble: kerb(),
      green: merged([cypress(-0.28, 0.12, 1.35), cypress(0.3, 0.26, 1), cypress(0.12, -0.36, 1.15)]),
    },
    ruin: {
      marble: merged([
        kerb(),
        ...brokenColumn(-0.3, -0.1, 0.62),
        ...brokenColumn(0.34, 0.2, 0.3),
        // Its drum, fallen beside it.
        new CylinderGeometry(0.12, 0.12, 0.42, 20)
          .rotateZ(Math.PI / 2)
          .rotateY(0.6)
          .translate(0.02, 0.13, 0.5),
      ]),
      green: merged([cypress(0.3, -0.4, 0.8)]),
    },
  };
}

function kerb(): BufferGeometry {
  return new TorusGeometry(0.93, 0.05, 8, 48).rotateX(Math.PI / 2).translate(0, 0.01, 0);
}

/** Torn out of the ground: strata in ledges, tapering to a few hanging points. */
function isletRock(): BufferGeometry {
  const rock = new CylinderGeometry(0.96, 0.02, 1.7, 56, 26, false).translate(0, -0.86, 0);
  const position = rock.getAttribute("position");
  for (let index = 0; index < position.count; index++) {
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
    const round = Math.hypot(x, z);
    if (round < 0.001) continue;
    const [wayX, wayZ] = [x / round, z / round];
    const down = clamp01(-y / 1.7);
    const bulk = noise(wayX * 1.7 + 9, wayZ * 1.7 + down * 2.4 + 9);
    const crumbs = noise(wayX * 6 + 31, wayZ * 6 + down * 13 + 31);
    const ledge = Math.abs(((down * 7 + bulk * 1.6) % 1) - 0.5);
    // The cone hollowed in, so what hangs lowest is thin.
    const girth = (1 - down) ** 0.35 * (0.62 + 0.62 * bulk) * (0.86 + 0.2 * crumbs + 0.14 * ledge);
    const reach = down < 0.02 ? round : round * (down < 0.1 ? 1 + (girth - 1) * (down / 0.1) : girth);
    const hang = 1 + 0.5 * (noise(wayX * 2.6 + 50, wayZ * 2.6 + 50) - 0.5) * down * 2;
    position.setXYZ(index, wayX * reach, y * hang, wayZ * reach);
  }
  rock.computeVertexNormals();
  return rock;
}

function lawn(): BufferGeometry {
  const top = new CylinderGeometry(0.91, 0.94, 0.05, 40, 1).translate(0, 0.01, 0);
  top.computeVertexNormals();
  return top;
}

/** A tall dark flame of a tree, ruffled all over. */
function cypress(x: number, z: number, height: number): BufferGeometry {
  const tree = new SphereGeometry(0.5, 22, 26);
  const position = tree.getAttribute("position");
  for (let index = 0; index < position.count; index++) {
    const [px, py, pz] = [position.getX(index), position.getY(index), position.getZ(index)];
    const up = py + 0.5;
    const ruffle = 0.8 + 0.42 * noise(px * 17 + x * 40 + 60, pz * 17 + py * 21 + 60);
    // Fullest a third of the way up.
    const girth = 0.36 * (1 - up * 0.55) * ruffle;
    position.setXYZ(index, px * girth, up * (0.96 + 0.06 * ruffle), pz * girth);
  }
  tree.computeVertexNormals();
  return tree.scale(height, height, height).translate(x, 0.02, z);
}

function brokenColumn(x: number, z: number, height: number): BufferGeometry[] {
  const [shaft, plinth, foot, head, slab] = column(x, z, height, 0.13);
  head?.dispose();
  slab?.dispose();
  const position = shaft!.getAttribute("position");
  for (let index = 0; index < position.count; index++) {
    const [px, py, pz] = [position.getX(index), position.getY(index), position.getZ(index)];
    if (py > height * 0.85) position.setY(index, py - 0.16 * noise(px * 14 + 20, pz * 14 + 20) - (px - x) * 0.5);
  }
  return [shaft!, plinth!, foot!, new CylinderGeometry(0.1, 0.1, 0.02, 16).translate(x, height * 0.86, z)];
}
