import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type Material,
  type Mesh,
  type MeshStandardMaterial,
  type Object3D,
} from "three";

/** One mesh of a piece, its node's placement (and quantization) baked into plain float geometry. */
export interface BakedPart {
  geometry: BufferGeometry;
  material: Material;
}

/** Every mesh of a piece (the loader splits one per material); pieces saved without normals get flat ones, as glTF says. */
export function bakedParts(node: Object3D | undefined): BakedPart[] {
  if (!node) return [];
  node.updateMatrixWorld(true);
  const parts: BakedPart[] = [];
  node.traverse((child) => {
    const mesh = child as Mesh;
    if (!mesh.isMesh) return;
    parts.push({ geometry: bakedGeometry(mesh), material: mesh.material as Material });
  });
  return parts;
}

function bakedGeometry(mesh: Mesh): BufferGeometry {
  const source = mesh.geometry;
  let geometry = new BufferGeometry();
  for (const name of ["position", "normal", "uv"] as const) {
    const attribute = source.getAttribute(name);
    if (!attribute) continue;
    const values = new Float32Array(attribute.count * attribute.itemSize);
    for (let index = 0; index < attribute.count; index++) {
      for (let part = 0; part < attribute.itemSize; part++) {
        values[index * attribute.itemSize + part] = attribute.getComponent(index, part);
      }
    }
    geometry.setAttribute(name, new Float32BufferAttribute(values, attribute.itemSize));
  }
  if (source.index) geometry.setIndex(Array.from(source.index.array));
  // Relative to the pack's root, which sits at the origin.
  geometry.applyMatrix4(mesh.matrixWorld);
  if (!geometry.getAttribute("normal")) {
    if (geometry.index) {
      const flat = geometry.toNonIndexed();
      geometry.dispose();
      geometry = flat;
    }
    geometry.computeVertexNormals();
  }
  return geometry;
}

/** A copy of the material with its colour multiplied by `tint`. */
export function tinted(material: Material, tint: string): Material {
  const copy = material.clone() as MeshStandardMaterial;
  copy.color?.multiply(new Color(tint));
  return copy;
}
