import {
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  PlaneGeometry,
  Sphere,
  SRGBColorSpace,
  Vector3,
  type Texture,
} from "three";

/** A picture standing in the scene: where, how large, and its own seed. */
export interface Sprite {
  x: number;
  y: number;
  z: number;
  size: number;
  seed: number;
}

/** One unit plane drawn at every sprite: `aPlace` is its place and size, `aSeed` its seed; the shader turns it. */
export function billboards(sprites: readonly Sprite[]): InstancedBufferGeometry {
  const plane = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(plane.getIndex());
  geometry.setAttribute("position", plane.getAttribute("position"));
  geometry.setAttribute("uv", plane.getAttribute("uv"));
  // Back to front from the camera's usual side: they're see-through and drawn in this order.
  const sorted = [...sprites].sort((a, b) => a.z - b.z);
  const places = new Float32Array(sorted.flatMap(({ x, y, z, size }) => [x, y, z, size]));
  geometry.setAttribute("aPlace", new InstancedBufferAttribute(places, 4));
  geometry.setAttribute("aSeed", new InstancedBufferAttribute(new Float32Array(sorted.map(({ seed }) => seed)), 1));
  geometry.instanceCount = sorted.length;
  const centre = new Vector3();
  for (const { x, y, z } of sorted) centre.add(new Vector3(x, y, z).divideScalar(sorted.length));
  const reach = Math.max(0, ...sorted.map(({ x, y, z, size }) => centre.distanceTo(new Vector3(x, y, z)) + size));
  geometry.boundingSphere = new Sphere(centre, reach);
  return geometry;
}

/** For useTexture: the sheet holds colour, not data. */
export function asColour(sheet: Texture | Texture[]): void {
  for (const texture of [sheet].flat()) texture.colorSpace = SRGBColorSpace;
}
