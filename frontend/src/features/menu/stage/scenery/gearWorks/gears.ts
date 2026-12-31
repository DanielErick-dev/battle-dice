import { CylinderGeometry, ExtrudeGeometry, Path, Shape, TorusGeometry, type BufferGeometry } from "three";
import { evenAngles } from "../kit/geometry";
import { joined, turned } from "../kit/turned";

const TAU = Math.PI * 2;
/** Shares of a tooth's size: how far it stands out of the pitch circle, and how deep the gap beside it goes. */
const TIP = 0.95;
const ROOT = 1.15;

/** A wheel's pitch radius: wheels of one tooth size mesh when their centres are the sum of these apart. */
export const pitchRadius = (teeth: number, tooth: number) => (teeth * tooth) / 2;

/** How far a wheel is turned when the one driving it, in `direction` from which it stands, is turned `driver`. */
export function meshed(driver: number, driverTeeth: number, teeth: number, direction: number): number {
  return direction + Math.PI - Math.PI / teeth + ((direction - driver) * driverTeeth) / teeth;
}

/** A toothed wheel lying on the XY plane, its first tooth towards +X, cut into spokes. */
export function gear(teeth: number, tooth: number, depth: number, spokes: number): BufferGeometry {
  const pitch = pitchRadius(teeth, tooth);
  const [tip, root] = [pitch + tooth * TIP, pitch - tooth * ROOT];
  const step = TAU / teeth;
  const shape = new Shape();
  for (let index = 0; index < teeth; index++) {
    const at = index * step;
    // Narrow at its tip, wide at its foot.
    for (const [angle, radius] of [
      [-0.3, root],
      [-0.13, tip],
      [0.13, tip],
      [0.3, root],
    ] as const) {
      const turn = at + angle * step;
      const to = [Math.cos(turn) * radius, Math.sin(turn) * radius] as const;
      if (index === 0 && angle === -0.3) shape.moveTo(...to);
      else shape.lineTo(...to);
    }
  }
  shape.closePath();

  const rim = root - Math.max(tooth * 1.3, pitch * 0.1);
  const hub = Math.max(tooth * 1.4, pitch * 0.24);
  const arm = pitch * 0.055;
  if (spokes > 0 && rim > hub * 1.4) {
    for (const from of evenAngles(spokes)) {
      const to = from + TAU / spokes;
      const window = new Path();
      // An arm keeps its width from hub to rim, so each edge clears it by a different angle.
      const [outer, inner] = [Math.asin(arm / rim), Math.asin(arm / hub)];
      window.absarc(0, 0, rim, from + outer, to - outer, false);
      window.absarc(0, 0, hub, to - inner, from + inner, true);
      window.closePath();
      shape.holes.push(window);
    }
  }
  const axle = new Path();
  axle.absarc(0, 0, hub * 0.36, 0, TAU, true);
  shape.holes.push(axle);
  const plate = new ExtrudeGeometry(shape, {
    depth,
    curveSegments: 10,
    bevelThickness: depth * 0.2,
    bevelSize: tooth * 0.1,
    bevelSegments: 2,
  }).translate(0, 0, -depth / 2);
  return joined([plate, ...fittings({ rim, root, hub, depth, spokes })]);
}

/** What a real wheel carries on each face: a raised rim, a stepped hub on its axle, and bolts at the head of each arm. */
function fittings({ rim, root, hub, depth, spokes }: Record<"rim" | "root" | "hub" | "depth" | "spokes", number>) {
  const face = depth * 0.7;
  const [middle, broad] = [(rim + root) / 2, (root - rim) / 2];
  return [1, -1].flatMap((side) => {
    const parts = [
      new TorusGeometry(middle + broad * 0.62, broad * 0.16, 8, 72),
      new TorusGeometry(middle - broad * 0.62, broad * 0.16, 8, 72),
      turned(
        [
          [hub * 0.36, 0],
          [hub * 0.92, 0],
          [hub * 0.88, depth * 0.22],
          [hub * 0.6, depth * 0.3],
          [hub * 0.56, depth * 0.62],
          [hub * 0.3, depth * 0.7],
          [hub * 0.26, depth * 0.95],
          [0.0001, depth],
        ],
        32,
      ).rotateX(Math.PI / 2),
      ...evenAngles(Math.max(4, spokes)).map((angle) =>
        new CylinderGeometry(broad * 0.3, broad * 0.36, depth * 0.24, 6)
          .rotateX(Math.PI / 2)
          .translate(Math.cos(angle) * middle, Math.sin(angle) * middle, depth * 0.06),
      ),
    ];
    return parts.map((part) => (side < 0 ? part.rotateY(Math.PI) : part).translate(0, 0, side * face));
  });
}
