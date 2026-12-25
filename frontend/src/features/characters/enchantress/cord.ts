import { Vector3 } from "three";

/** Rings along the cord and corners round each; the whole mesh is rebuilt in place every frame. */
export const CORD = { rings: 88, sides: 8 } as const;
/** Share of the rings that goes to the loops round the charmed one's chest, and how many times it goes round. */
export const LOOP_SHARE = 0.36;
const LOOPS = 2.25;
/** How far below the straight line a slack cord hangs, per unit of its length. */
const SAG = 0.18;

export interface CordShape {
  start: Vector3;
  /** Middle of the chest it is tied round, and the loops' radius there. */
  chest: Vector3;
  loop: number;
  /** 0 hanging loose, 1 pulled taut. */
  tension: number;
  time: number;
}

const knot = new Vector3();
const toHer = new Vector3();
const across = new Vector3();
const mid = new Vector3();

/** The cord's middle line from her hand to the knot, then round the chest: `CORD.rings` points written into `line`. */
export function cordLine(line: readonly Vector3[], { start, chest, loop, tension, time }: CordShape): void {
  toHer.subVectors(start, chest).setY(0);
  if (toHer.lengthSq() < 1e-6) toHer.set(0, 0, 1);
  toHer.normalize();
  across.set(toHer.z, 0, -toHer.x);
  knot.copy(chest).addScaledVector(toHer, loop);
  const length = start.distanceTo(knot);
  const free = Math.round(line.length * (1 - LOOP_SHARE));
  const slack = 1 - tension;
  mid.lerpVectors(start, knot, 0.5);
  mid.y -= length * SAG * slack;

  line.forEach((point, index) => {
    if (index < free) {
      const t = index / free;
      const a = (1 - t) * (1 - t);
      const b = 2 * (1 - t) * t;
      const c = t * t;
      point.set(
        a * start.x + b * mid.x + c * knot.x,
        a * start.y + b * mid.y + c * knot.y,
        a * start.z + b * mid.z + c * knot.z,
      );
      // Still at both ends: slack it sways slowly, taut it hums.
      const held = Math.sin(Math.PI * t);
      const sway =
        Math.sin(time * 1.4 + t * 5 + length) * 0.07 * slack + Math.sin(time * 34 + t * 30) * 0.012 * tension;
      point.addScaledVector(across, sway * held);
      point.y += Math.sin(time * 1.9 + t * 7) * 0.05 * slack * held;
      return;
    }
    const t = (index - free) / (line.length - 1 - free);
    const turn = t * LOOPS * Math.PI * 2;
    // Each turn lies under the last, tilted, and tightens when she pulls.
    const reach = loop * (1 - 0.1 * tension + 0.03 * Math.sin(turn * 3));
    point.copy(chest);
    point.addScaledVector(toHer, Math.cos(turn) * reach).addScaledVector(across, Math.sin(turn) * reach);
    point.y += -t * 0.26 + Math.sin(turn + 0.6) * 0.05 - Math.sin(0.6) * 0.05;
  });
}

const tangent = new Vector3();
const lastTangent = new Vector3();
const side = new Vector3();
const up = new Vector3();
const bend = new Vector3();

/** Skins `line` with a round cord: corner positions and normals, the frame carried along so it never flips. */
export function skinCord(
  line: readonly Vector3[],
  radius: (share: number) => number,
  positions: Float32Array,
  normals: Float32Array,
  lengths: Float32Array,
): void {
  let run = 0;
  for (let ring = 0; ring < line.length; ring++) {
    const here = line[ring]!;
    tangent.subVectors(line[Math.min(ring + 1, line.length - 1)]!, line[Math.max(ring - 1, 0)]!);
    if (tangent.lengthSq() < 1e-10) tangent.copy(ring === 0 ? up.set(0, 1, 0) : lastTangent);
    tangent.normalize();
    if (ring === 0) {
      side.set(0, 1, 0).cross(tangent);
      if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    } else {
      run += here.distanceTo(line[ring - 1]!);
      side.addScaledVector(bend.copy(tangent), -side.dot(tangent));
    }
    side.normalize();
    up.crossVectors(tangent, side);
    lastTangent.copy(tangent);
    const reach = radius(ring / (line.length - 1));
    for (let corner = 0; corner <= CORD.sides; corner++) {
      const angle = (corner / CORD.sides) * Math.PI * 2;
      const x = Math.cos(angle);
      const y = Math.sin(angle);
      const at = (ring * (CORD.sides + 1) + corner) * 3;
      const nx = side.x * x + up.x * y;
      const ny = side.y * x + up.y * y;
      const nz = side.z * x + up.z * y;
      normals[at] = nx;
      normals[at + 1] = ny;
      normals[at + 2] = nz;
      positions[at] = here.x + nx * reach;
      positions[at + 1] = here.y + ny * reach;
      positions[at + 2] = here.z + nz * reach;
      lengths[at / 3] = run;
    }
  }
}

/** Triangles joining each ring to the next, and how far round each corner is (0 to 1). */
export function cordTopology(rings: number): { index: number[]; round: Float32Array } {
  const corners = CORD.sides + 1;
  const index: number[] = [];
  const round = new Float32Array(rings * corners);
  for (let ring = 0; ring < rings; ring++) {
    for (let corner = 0; corner < corners; corner++) {
      round[ring * corners + corner] = corner / CORD.sides;
      if (ring === rings - 1 || corner === CORD.sides) continue;
      const a = ring * corners + corner;
      index.push(a, a + 1, a + corners, a + 1, a + corners + 1, a + corners);
    }
  }
  return { index, round };
}
