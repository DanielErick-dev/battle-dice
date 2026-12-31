/** The elder tree's shape: strands that rise as roots, twine into one trunk and part again as boughs. */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { RandomSource } from "@/game/domain/core/random";

const TAU = Math.PI * 2;
const STRANDS = 8;
/** How far the trunk leans on its way up, towards her and over her. */
const LEAN = new Vector3(-0.2, 0, 0.12);

export interface Elder {
  bark: BufferGeometry;
  /** Where leaves grow: x, y, z and how far out along its twig, four numbers each. */
  leaves: Float32Array;
}

export function growElder(random: RandomSource, leaves: number): Elder {
  const tubes: BufferGeometry[] = [];
  const twigs: CatmullRomCurve3[] = [];
  for (let strand = 0; strand < STRANDS; strand++) {
    const from = (strand / STRANDS) * TAU + random() * 0.3;
    const curve = new CatmullRomCurve3(strandPoints(from, random));
    const thick = 0.052 + random() * 0.026;
    tubes.push(limb(curve, 72, 9, (t) => thick * (t < 0.2 ? 0.35 + 3.4 * t : 1.03 - 0.95 * ((t - 0.2) / 0.8) ** 1.1)));
    twigs.push(curve);
    for (let twig = 0; twig < 6; twig++) {
      const along = 0.62 + twig * 0.062;
      const root = curve.getPointAt(along);
      const way = curve.getTangentAt(along);
      const turn = random() * TAU;
      const out = new Vector3(Math.cos(turn), 0.15 + random() * 0.5, Math.sin(turn) * 0.8).addScaledVector(way, 0.8);
      const long = 0.2 + random() * 0.24;
      const bough = new CatmullRomCurve3([
        root,
        root.clone().addScaledVector(out, long * 0.4),
        root
          .clone()
          .addScaledVector(out, long)
          .add(new Vector3(0, -0.05 - random() * 0.09, 0)),
      ]);
      tubes.push(limb(bough, 8, 5, (t) => 0.017 * (1.1 - t)));
      twigs.push(bough);
    }
  }
  const bark = mergeGeometries(tubes);
  tubes.forEach((tube) => tube.dispose());
  return { bark, leaves: leafSpots(twigs, leaves, random) };
}

function strandPoints(from: number, random: RandomSource): Vector3[] {
  const twist = 2.1;
  const at = (turn: number, out: number, y: number, lean: number) =>
    new Vector3(Math.cos(turn) * out, y, Math.sin(turn) * out).addScaledVector(LEAN, lean);
  const spread = 0.42 + random() * 0.2;
  const crown = from + twist + 0.5;
  const reach = 0.42 + random() * 0.3;
  const top = 1.8 + random() * 0.34;
  return [
    at(from - 0.35, spread, -0.05, 0),
    at(from - 0.2, spread * 0.66, 0.035 + random() * 0.03, 0),
    at(from, 0.2, 0.17, 0),
    at(from + twist * 0.33, 0.118, 0.5, 0.2),
    at(from + twist * 0.66, 0.095, 0.9, 0.55),
    at(from + twist, 0.13, 1.24, 1),
    at(crown, reach * 0.55, 1.24 + (top - 1.24) * 0.55, 1.6),
    at(crown + 0.2, reach, top, 2),
  ];
}

/** A round limb along `curve`, `thickness(t)` at each point of it, ridged like old wood. */
function limb(curve: CatmullRomCurve3, segments: number, sides: number, thickness: (t: number) => number) {
  const { normals, binormals } = curve.computeFrenetFrames(segments, false);
  const positions: number[] = [];
  const index: number[] = [];
  const point = new Vector3();
  for (let ring = 0; ring <= segments; ring++) {
    const t = ring / segments;
    curve.getPointAt(t, point);
    for (let side = 0; side <= sides; side++) {
      const angle = (side / sides) * TAU;
      const radius = Math.max(0.002, thickness(t)) * (1 + 0.13 * Math.sin(angle * 3 + t * 17));
      const [across, up] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
      const [normal, binormal] = [normals[ring]!, binormals[ring]!];
      positions.push(
        point.x + normal.x * across + binormal.x * up,
        point.y + normal.y * across + binormal.y * up,
        point.z + normal.z * across + binormal.z * up,
      );
      if (ring === segments || side === sides) continue;
      const low = ring * (sides + 1) + side;
      const high = low + sides + 1;
      index.push(low, low + 1, high, high, low + 1, high + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function leafSpots(twigs: readonly CatmullRomCurve3[], count: number, random: RandomSource): Float32Array {
  const spots = new Float32Array(count * 4);
  const point = new Vector3();
  for (let leaf = 0; leaf < count; leaf++) {
    const index = Math.floor(random() * twigs.length);
    // The strands themselves (every seventh) bear leaves only at their tops.
    const out = index % 7 === 0 ? 0.86 + 0.14 * random() : 0.25 + 0.8 * random() ** 0.7;
    twigs[index]!.getPointAt(Math.min(1, out), point);
    const loose = 0.075;
    spots.set(
      [
        point.x + (random() - 0.5) * 2 * loose,
        point.y + (random() - 0.6) * 2 * loose,
        point.z + (random() - 0.5) * 2 * loose,
        Math.min(1, out),
      ],
      leaf * 4,
    );
  }
  return spots;
}
