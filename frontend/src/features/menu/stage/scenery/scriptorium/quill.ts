import { BufferAttribute, CylinderGeometry, DoubleSide, MeshStandardMaterial, PlaneGeometry } from "three";
import { joined } from "../kit/turned";

const LONG = 0.34;

/** A raven's quill standing on its nib at the origin, curving back as it goes up. */
export function quillGeometry() {
  const vane = new PlaneGeometry(1, 1, 8, 28).translate(0, 0.5, 0);
  const at = vane.getAttribute("position");
  for (let index = 0; index < at.count; index++) {
    const [across, up] = [at.getX(index) * 2, at.getY(index)];
    // Wider on one side of the shaft, its barbs parted here and there.
    const parted = 1 - 0.3 * Math.max(0, Math.sin(up * 41 + Math.sign(across) * 2)) ** 8;
    const wide = Math.sin(Math.PI * (0.06 + up * 0.93)) ** 0.7 * (across > 0 ? 0.04 : 0.026) * parted;
    const y = LONG * (0.28 + 0.72 * up) + Math.abs(across) * 0.022;
    at.setXYZ(index, across * wide, y, bend(y) + 0.1 * across * across * wide);
  }
  vane.computeVertexNormals();
  const shaft = new CylinderGeometry(0.0012, 0.0032, LONG, 6, 14).translate(0, LONG / 2, 0);
  const spine = shaft.getAttribute("position") as BufferAttribute;
  for (let index = 0; index < spine.count; index++) spine.setZ(index, spine.getZ(index) + bend(spine.getY(index)));
  return joined([vane, shaft]);
}

const bend = (y: number) => 0.5 * y * y;

export const quillMaterial = () =>
  new MeshStandardMaterial({
    color: "#17121c",
    emissive: "#2a0610",
    roughness: 0.42,
    metalness: 0.25,
    side: DoubleSide,
  });
