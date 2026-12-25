import { BufferGeometry, Float32BufferAttribute } from "three";
import { smoothstepBetween } from "@/features/characters/shared/easing";
import { TILE_HEIGHT } from "@/features/shared/board/boardLayout";
import type { SlabOutline } from "@/features/shared/board/slab";
import { noise } from "../../environment/island/terrainNoise";

/** Corners round each ring of the crag. */
const ROUND = 56;
/** Its rings from the middle out, as shares of the way to the slab's edge, then down its side to under the ground. */
const TOP = [0.3, 0.55, 0.75, 0.88, 0.95] as const;
const SIDE = [
  { out: 0.99, down: 0.12 },
  { out: 1.0, down: 0.4 },
  { out: 1.035, down: 0.72 },
  { out: 1.12, down: 1.25 },
] as const;
/** The marks are laid flat over this share of the top: it stays level there. */
const LEVEL = 0.6;

/** How far the slab's edge is from its middle at an angle. */
function edgeAt(outline: SlabOutline, angle: number): number {
  const [dx, dz] = [Math.cos(angle), Math.sin(angle)];
  let best = 0;
  outline.forEach(([ax, az], index) => {
    const [bx, bz] = outline[(index + 1) % outline.length]!;
    const [ex, ez] = [bx - ax, bz - az];
    const facing = dx * ez - dz * ex;
    if (Math.abs(facing) < 1e-9) return;
    const reach = (ax * ez - az * ex) / facing;
    const along = (ax * dz - az * dx) / facing;
    if (reach > 0 && along >= -1e-6 && along <= 1 + 1e-6) best = Math.max(best, reach);
  });
  return best;
}

/**
 * A slab of broken basalt in place of a cut one: chipped all round, worn towards its rim, its foot spreading into the
 * ground. `at` is its spot in the noise: none matches another. `aCalm` (1 in the middle) keeps lava off the marks, `aFirelight`
 * lights the foot from below (see withMoltenRock).
 */
export function cragSlab(outline: SlabOutline, at: readonly [number, number]): BufferGeometry {
  const positions = [0, TILE_HEIGHT / 2, 0];
  const calm = [1];
  const light = [0];
  const angles = Array.from({ length: ROUND }, (_, corner) => (corner / ROUND) * Math.PI * 2);
  const round = angles.reduce((sum, angle) => sum + edgeAt(outline, angle), 0) / ROUND;
  const rims = angles.map((angle) => {
    const [cx, cz] = [Math.cos(angle), Math.sin(angle)];
    const chips = noise(cx * 2.1 + at[0], cz * 2.1 + at[1]) - 0.5 + (noise(cx * 6 + at[0], cz * 6 + at[1]) - 0.5) * 0.6;
    // Its corners broke off long ago: only part of what sticks out past a round slab is left.
    const reach = edgeAt(outline, angle);
    const worn = reach > round ? round + (reach - round) * 0.55 : reach;
    return { cx, cz, reach: worn + chips * 0.2 };
  });
  const ring = (out: number, height: (x: number, z: number) => number, foot: number) => {
    rims.forEach(({ cx, cz, reach }) => {
      const [x, z] = [cx * reach * out, cz * reach * out];
      positions.push(x, height(x, z), z);
      calm.push(foot > 0 ? 0 : 1 - smoothstepBetween(0.5, 0.85, out));
      light.push(foot);
    });
  };
  for (const out of TOP) {
    const worn = smoothstepBetween(LEVEL, 1, out);
    ring(out, (x, z) => TILE_HEIGHT / 2 - worn * (0.02 + noise((x + at[0]) * 2.6, (z + at[1]) * 2.6) * 0.09), 0);
  }
  for (const { out, down } of SIDE) {
    ring(
      out,
      (x, z) => TILE_HEIGHT / 2 - TILE_HEIGHT * down - noise((x + at[0]) * 3.4, (z + at[1]) * 3.4 + down * 5) * 0.05,
      smoothstepBetween(0.1, 1, down) * 0.85,
    );
  }

  const indices: number[] = [];
  const rings = TOP.length + SIDE.length;
  for (let corner = 0; corner < ROUND; corner++) {
    const next = (corner + 1) % ROUND;
    indices.push(0, 1 + next, 1 + corner);
    for (let step = 0; step < rings - 1; step++) {
      const [inner, outer] = [1 + step * ROUND, 1 + (step + 1) * ROUND];
      indices.push(inner + corner, inner + next, outer + corner, inner + next, outer + next, outer + corner);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aCalm", new Float32BufferAttribute(calm, 1));
  geometry.setAttribute("aFirelight", new Float32BufferAttribute(light, 1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
