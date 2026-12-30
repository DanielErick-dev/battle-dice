/** The Celestial Aegis's round shield, as on its card: a dished golden disc, a boss, a sun's rays in relief, a studded rim. */
import { BufferGeometry, ConeGeometry, LatheGeometry, SphereGeometry, TorusGeometry, Vector2 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const RAYS = 12;
const STUDS = 16;
/** Across the disc, from the boss out: distance from the middle, height of the metal. */
const PROFILE: readonly [number, number][] = [
  [0, 0.2],
  [0.09, 0.185],
  [0.15, 0.13],
  [0.17, 0.1],
  [0.5, 0.055],
  [0.78, 0],
  [0.8, 0.035],
  [0.86, 0.045],
  [0.93, 0.03],
  [0.95, -0.02],
  [0.8, -0.05],
  [0, 0.04],
];

/** Radius about 1, its face towards +z. */
export function sunShieldGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [
    new LatheGeometry(
      PROFILE.map(([out, up]) => new Vector2(out, up)),
      48,
    ),
    new TorusGeometry(0.48, 0.014, 6, 48).rotateX(Math.PI / 2).translate(0, 0.065, 0),
  ];
  for (let ray = 0; ray < RAYS; ray++) {
    // Long and short by turns, flattened onto the disc.
    const length = ray % 2 === 0 ? 0.52 : 0.34;
    parts.push(
      new ConeGeometry(0.055, length, 4)
        .rotateZ(-Math.PI / 2)
        .scale(1, 0.5, 1)
        .rotateZ(-0.1)
        .translate(0.19 + length / 2, 0.095, 0)
        .rotateY((ray / RAYS) * Math.PI * 2),
    );
  }
  for (let stud = 0; stud < STUDS; stud++) {
    const angle = (stud / STUDS) * Math.PI * 2;
    parts.push(new SphereGeometry(0.026, 6, 4).translate(Math.cos(angle) * 0.875, 0.045, Math.sin(angle) * 0.875));
  }
  const whole = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return whole.rotateX(Math.PI / 2);
}
