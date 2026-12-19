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

/** A floating island one unit in radius: a marble top over a rough tapering underside, and the golden orb on it. */
export function isletShapes(): { marble: BufferGeometry; gold: BufferGeometry } {
  const outline = [
    [0, -1.5],
    [0.16, -1.25],
    [0.3, -0.8],
    [0.62, -0.5],
    [0.82, -0.2],
    [1, -0.12],
    [1, 0],
    [0, 0],
  ].map(([radius, y]) => new Vector2(radius, y));
  const body = new LatheGeometry(outline, 40);
  const position = body.getAttribute("position");
  for (let index = 0; index < position.count; index++) {
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
    // Only the rock underneath is rough; the top stays round.
    if (y > -0.15) continue;
    const round = Math.hypot(x, z) || 1;
    const girth = 0.75 + 0.6 * noise((x / round) * 2.2 + 9, (z / round) * 2.2 + y * 3 + 9);
    position.setXYZ(index, x * girth, y * (0.8 + 0.4 * girth), z * girth);
  }
  body.computeVertexNormals();
  return {
    marble: merged([body, ...column(0, 0, 0.75, 0.14)]),
    gold: merged([
      new SphereGeometry(0.24, 18, 12).translate(0, 1.12, 0),
      new TorusGeometry(0.38, 0.025, 6, 32).rotateX(1.1).translate(0, 1.12, 0),
      new TorusGeometry(0.9, 0.035, 6, 40).rotateX(Math.PI / 2).translate(0, 0.01, 0),
    ]),
  };
}
