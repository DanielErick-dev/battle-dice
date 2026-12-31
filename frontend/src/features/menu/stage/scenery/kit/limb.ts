import { BufferAttribute, BufferGeometry, Vector3, type CatmullRomCurve3 } from "three";

const TAU = Math.PI * 2;

/** A round limb along `curve`, `thickness(t)` at each point of it, ridged like old wood. */
export function limb(curve: CatmullRomCurve3, segments: number, sides: number, thickness: (t: number) => number) {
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
