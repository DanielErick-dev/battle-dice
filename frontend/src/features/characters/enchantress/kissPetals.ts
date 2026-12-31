import { BufferGeometry, DoubleSide, Float32BufferAttribute, MeshStandardMaterial } from "three";

const ACROSS = 6;
const ALONG = 7;

/** A real rose petal one unit long, its middle on the origin: cupped across, its lip rolling back. */
export function cuppedPetal(): BufferGeometry {
  const points: number[] = [];
  const faces: number[] = [];
  for (let row = 0; row <= ALONG; row++) {
    const v = row / ALONG;
    // Narrow where it held to the flower, widest past the middle, rounded at the lip.
    const half = 0.44 * Math.sin(Math.PI * (0.06 + 0.9 * v) ** 1.35) ** 0.75;
    for (let column = 0; column <= ACROSS; column++) {
      const u = (column / ACROSS) * 2 - 1;
      const lip = Math.max(0, v - 0.7);
      points.push(
        u * half,
        v - 0.5 - 0.06 * u * u * v,
        0.32 * (u * half) ** 2 * 3 + 0.16 * (v - 0.5) ** 2 - lip * lip * 1.6,
      );
      if (row === ALONG || column === ACROSS) continue;
      const at = row * (ACROSS + 1) + column;
      faces.push(at, at + 1, at + ACROSS + 1, at + 1, at + ACROSS + 2, at + ACROSS + 1);
    }
  }
  const petal = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(points, 3));
  petal.setIndex(faces);
  petal.computeVertexNormals();
  return petal;
}

/** Velvet: a dark red with a little light of its own, so it never goes black against the night. */
export function petalVelvet(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: "#a30f2d",
    emissive: "#8a0c26",
    emissiveIntensity: 0.4,
    roughness: 0.6,
    side: DoubleSide,
  });
}
