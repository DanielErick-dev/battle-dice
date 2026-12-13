import {
  BufferGeometry,
  Frustum,
  type BufferAttribute,
  type InterleavedBufferAttribute,
  type Mesh,
  type Object3D,
} from "three";

const reported = new WeakSet<object>();

function pathOf(object: Object3D): string {
  const names: string[] = [];
  for (let node: Object3D | null = object; node; node = node.parent) names.push(node.name || node.type);
  return names.slice(0, 6).join(" ← ");
}

type PositionAttribute = Pick<BufferAttribute | InterleavedBufferAttribute, "count" | "getX" | "getY" | "getZ">;

/** The first vertex with a NaN coordinate, or -1; by accessor, since an interleaved array also holds other attributes. */
export function firstNanVertex(position: PositionAttribute): number {
  for (let i = 0; i < position.count; i++) {
    if (Number.isNaN(position.getX(i)) || Number.isNaN(position.getY(i)) || Number.isNaN(position.getZ(i))) return i;
  }
  return -1;
}

/** Dev only: names the object whose geometry has NaN positions, which three's own warning leaves out. */
export function reportNanGeometry(): void {
  if (process.env.NODE_ENV === "production" || (Frustum.prototype as { nanReport?: boolean }).nanReport) return;
  (Frustum.prototype as { nanReport?: boolean }).nanReport = true;
  const intersects = Frustum.prototype.intersectsObject;
  Frustum.prototype.intersectsObject = function (object: Object3D) {
    const result = intersects.call(this, object);
    const geometry = (object as Mesh).geometry;
    if (geometry?.boundingSphere && Number.isNaN(geometry.boundingSphere.radius) && !reported.has(geometry)) {
      reported.add(geometry);
      console.error(`NaN geometry in: ${pathOf(object)} (${geometry.type})`);
    }
    return result;
  };
  // Objects that skip frustum culling never reach the check above: catch the geometry itself, with who computed it.
  const compute = BufferGeometry.prototype.computeBoundingSphere;
  BufferGeometry.prototype.computeBoundingSphere = function (this: BufferGeometry) {
    compute.call(this);
    if (!this.boundingSphere || !Number.isNaN(this.boundingSphere.radius) || reported.has(this)) return;
    reported.add(this);
    const position = this.getAttribute("position");
    const firstNan = position ? firstNanVertex(position) : -1;
    console.error(
      `NaN geometry "${this.name || this.type}": ${position?.count ?? 0} vertices, first NaN at vertex ${firstNan}`,
      new Error("computed here").stack,
    );
  };
}
