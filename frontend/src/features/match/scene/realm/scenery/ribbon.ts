import { BufferGeometry, Float32BufferAttribute } from "three";
import type { LinePoint } from "./centreLine";

/** A corner of the ribbon's cross-section: how far to the left of the middle, and how high over the floor. */
export type ProfilePoint = readonly [across: number, up: number];

/** A strip swept along the line with the given cross-section (left to right, seen along the way), its corners sharp. */
export function sweep(line: readonly LinePoint[], profile: readonly ProfilePoint[]): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const put = ({ x, y, z, wayX, wayZ }: LinePoint, [across, up]: ProfilePoint) =>
    positions.push(x + wayZ * across, y + up, z - wayX * across);
  for (let side = 1; side < profile.length; side++) {
    const start = positions.length / 3;
    line.forEach((point, index) => {
      put(point, profile[side - 1]!);
      put(point, profile[side]!);
      if (index === 0) return;
      const [a, b, c, d] = [index * 2 - 2, index * 2 - 1, index * 2, index * 2 + 1].map((at) => start + at) as [
        number,
        number,
        number,
        number,
      ];
      indices.push(a, b, c, b, d, c);
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
