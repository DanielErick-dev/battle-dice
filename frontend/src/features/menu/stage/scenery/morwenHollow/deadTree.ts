/** Her dead tree: a trunk wrung like a cloth, its boughs ending in claws. Built round its own foot. */
import { CatmullRomCurve3, Vector3, type BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { RandomSource } from "@/game/domain/core/random";
import { limb } from "../kit/limb";

const TAU = Math.PI * 2;
const STRANDS = 5;

type Point = readonly [number, number, number];

/** The great boughs, from the fork: one arches right over her for the spider to hang from. */
const BOUGHS: readonly { points: readonly Point[]; thick: number }[] = [
  {
    points: [
      [0.02, 1.0, 0],
      [0.16, 1.5, 0.02],
      [0.5, 1.98, 0.06],
      [0.98, 2.14, 0.1],
      [1.42, 1.98, 0.14],
      [1.6, 1.72, 0.16],
    ],
    thick: 0.062,
  },
  {
    points: [
      [0, 1.0, 0],
      [-0.14, 1.4, 0.05],
      [-0.1, 1.8, 0.02],
      [-0.3, 2.12, 0.1],
      [-0.22, 2.3, 0.12],
    ],
    thick: 0.054,
  },
  {
    points: [
      [-0.02, 0.85, 0.02],
      [-0.3, 1.1, 0.14],
      [-0.42, 1.42, 0.2],
      [-0.6, 1.5, 0.26],
      [-0.66, 1.68, 0.26],
    ],
    thick: 0.042,
  },
];

const curveOf = (points: readonly Point[]) => new CatmullRomCurve3(points.map((point) => new Vector3(...point)));

export function growDeadTree(random: RandomSource): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let strand = 0; strand < STRANDS; strand++) {
    const from = (strand / STRANDS) * TAU + random() * 0.4;
    const reach = 0.36 + random() * 0.22;
    const at = (turn: number, out: number, y: number): Point => [
      Math.cos(turn) * out - Math.sin(y * 2.6) * 0.09,
      y,
      Math.sin(turn) * out,
    ];
    const curve = curveOf([
      at(from - 0.5, reach, -0.05),
      at(from - 0.3, reach * 0.62, 0.07 + random() * 0.05),
      at(from, 0.15, 0.2),
      at(from + 1.5, 0.085, 0.55),
      at(from + 3, 0.06, 0.9),
      at(from + 3.8, 0.035, 1.14),
    ]);
    parts.push(limb(curve, 56, 9, (t) => 0.09 * (t < 0.3 ? 0.25 + 2.5 * t : 1.12 - 0.5 * t)));
  }
  for (const { points, thick } of BOUGHS) {
    const curve = curveOf(points);
    parts.push(limb(curve, 48, 9, (t) => thick * (1.05 - 0.88 * t)));
    for (let twig = 0; twig < 9; twig++) {
      const along = 0.34 + twig * 0.075;
      const root = curve.getPointAt(Math.min(0.99, along));
      const out = new Vector3(random() - 0.5, random() * 0.9 - 0.25, random() - 0.5)
        .normalize()
        .addScaledVector(curve.getTangentAt(Math.min(0.99, along)), 0.7);
      parts.push(...claw(root, out, 0.15 + random() * 0.2, thick * (1 - along) * 0.75 + 0.006, random));
    }
  }
  const tree = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return tree;
}

/** A twig that jerks one way and the other, and splits into two crooked fingers. */
function claw(root: Vector3, way: Vector3, long: number, thick: number, random: RandomSource): BufferGeometry[] {
  const bend = () => new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(long * 0.55);
  const elbow = root
    .clone()
    .addScaledVector(way, long * 0.5)
    .add(bend());
  const finger = () => {
    const tip = elbow
      .clone()
      .addScaledVector(way, long * 0.45)
      .add(bend());
    const curl = tip.clone().add(new Vector3(0, -long * 0.3, 0));
    return limb(new CatmullRomCurve3([elbow, tip, curl]), 8, 5, (t) => thick * 0.55 * (1.05 - t));
  };
  return [
    limb(new CatmullRomCurve3([root, elbow.clone().lerp(root, 0.4), elbow]), 7, 5, (t) => thick * (1 - 0.42 * t)),
    finger(),
    finger(),
  ];
}
