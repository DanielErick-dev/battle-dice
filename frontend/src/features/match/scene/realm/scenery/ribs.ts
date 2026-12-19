import { CatmullRomCurve3, TubeGeometry, Vector3, type BufferGeometry } from "three";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { heavenArches } from "./heavenPlan";
import type { LinePoint } from "./centreLine";

/** One rib of a buried giant, its foot beside the track and its tip curling in over it (x across, y up). */
const RIB = [
  [2.55, -0.5],
  [3.05, 0.9],
  [2.75, 2.5],
  [1.75, 3.55],
  [0.75, 3.85],
] as const;
const RIB_RADIUS = 0.3;
/** A pair over every this many tiles. */
const RIBS_EVERY = 2;
/** On the inside of a bend the feet crowd together: no closer than this. */
const RIBS_APART = 2.6;
const [ALONG, ROUND] = [18, 7];

export function ribGeometry(): BufferGeometry {
  const curve = new CatmullRomCurve3(RIB.map(([x, y]) => new Vector3(x, y, 0)));
  const geometry = new TubeGeometry(curve, ALONG, RIB_RADIUS, ROUND, false);
  const position = geometry.getAttribute("position");
  const [centre, corner] = [new Vector3(), new Vector3()];
  for (let ring = 0; ring <= ALONG; ring++) {
    curve.getPointAt(ring / ALONG, centre);
    // Thick at the foot, a point at the tip.
    const girth = 1 - (ring / ALONG) ** 1.8 * 0.96;
    for (let side = 0; side <= ROUND; side++) {
      const index = ring * (ROUND + 1) + side;
      corner.fromBufferAttribute(position, index).lerp(centre, 1 - girth);
      position.setXYZ(index, corner.x, corner.y, corner.z);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** A rib's foot and turn; each pair shares a spot, the second turned half round. */
export interface Rib {
  x: number;
  y: number;
  z: number;
  turn: number;
}

/** Ribs in pairs between tiles; left out where a foot would land on another bend or against another rib. */
export function hellRibs(line: readonly LinePoint[], positions: readonly Vec3[]): Rib[] {
  const feet: { x: number; z: number }[] = [];
  return heavenArches(line, positions, RIBS_EVERY).flatMap(({ x, y, z, turn }) =>
    [turn, turn + Math.PI].flatMap((side) => {
      const foot = { x: x + Math.cos(side) * 2.8, z: z - Math.sin(side) * 2.8 };
      const onTile = positions.some(([tx, , tz]) => Math.hypot(tx - foot.x, tz - foot.z) < 2.2);
      if (onTile || feet.some((other) => Math.hypot(other.x - foot.x, other.z - foot.z) < RIBS_APART)) return [];
      feet.push(foot);
      return [{ x, y, z, turn: side }];
    }),
  );
}
