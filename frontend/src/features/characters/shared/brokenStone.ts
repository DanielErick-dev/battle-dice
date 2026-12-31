import { BufferAttribute, Color, IcosahedronGeometry, type BufferGeometry } from "three";
import { jitter } from "./hash";

/** Faces a chip is struck flat along, and how deep the deepest cuts in (shares of its size). */
const CUTS = 7;
const DEEPEST = 0.5;

/** A chip of stone about 1 across the middle: struck flat on a few sides, each face its own grey. */
export function brokenStone(seed: number): BufferGeometry {
  const stone = new IcosahedronGeometry(1, 2);
  const position = stone.getAttribute("position");
  const cuts = Array.from({ length: CUTS }, (_, cut) => {
    const up = jitter(seed * 31 + cut, 1) * 2 - 1;
    const turn = jitter(seed * 31 + cut, 2) * Math.PI * 2;
    const flat = Math.sqrt(1 - up * up);
    return [Math.cos(turn) * flat, up, Math.sin(turn) * flat, 1 - DEEPEST * jitter(seed * 31 + cut, 3)] as const;
  });
  for (let index = 0; index < position.count; index++) {
    let [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
    for (const [a, b, c, off] of cuts) {
      const past = Math.max(0, x * a + y * b + z * c - off);
      [x, y, z] = [x - a * past, y - b * past, z - c * past];
    }
    position.setXYZ(index, x, y * 0.72, z * 0.86);
  }
  stone.computeVertexNormals();
  const [colors, shade] = [new Float32Array(position.count * 3), new Color()];
  for (let index = 0; index < position.count; index++) {
    const face = Math.floor(index / 3);
    shade.setScalar(0.62 + 0.5 * jitter(face + seed * 97, 4)).toArray(colors, index * 3);
  }
  stone.setAttribute("color", new BufferAttribute(colors, 3));
  return stone;
}
