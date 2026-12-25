import { BufferGeometry, Float32BufferAttribute } from "three";

const SEGMENTS = 64;
/** Each circle of the band: its radius and how opaque it is, clear at both rims so the edge never looks jagged. */
const BAND = [
  { radius: 0.12, alpha: 0 },
  { radius: 0.34, alpha: 1 },
  { radius: 0.92, alpha: 1 },
  { radius: 1.12, alpha: 0 },
];

/** The band of ground a player's light falls on (see GroundMark), lying in x-y facing +z, its rims fading out through the vertices' alpha. */
export function softRing(): BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const across = BAND.length;
  for (let segment = 0; segment <= SEGMENTS; segment++) {
    const angle = (segment / SEGMENTS) * Math.PI * 2;
    BAND.forEach(({ radius, alpha }, row) => {
      positions.push(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      colors.push(1, 1, 1, alpha);
      if (segment === SEGMENTS || row === across - 1) return;
      const here = segment * across + row;
      indices.push(here, here + 1, here + across, here + 1, here + across + 1, here + across);
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 4));
  geometry.setIndex(indices);
  return geometry;
}
