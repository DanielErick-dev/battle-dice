import { useMemo } from "react";
import type { BufferGeometry, MeshStandardMaterial } from "three";
import { usePropMesh } from "../core/props";
import { useDisposable } from "../shared/disposal";

/** Meshy painted her sword and her scale as dull as wood: polished to go with her armour. */
function gilded(material: MeshStandardMaterial): MeshStandardMaterial {
  const copy = material.clone();
  copy.metalnessMap = copy.roughnessMap = null;
  copy.metalness = 0.85;
  copy.roughness = 0.3;
  copy.color.set("#fff0cf").multiplyScalar(1.5);
  // The board's night has little for metal to mirror.
  copy.emissive.set("#4a3513");
  copy.emissiveIntensity = 0.35;
  return copy;
}

/** One of her props, in polished gold. */
export function useGilded(id: "justiceSword" | "scaleBeam" | "scalePan"): {
  geometry: BufferGeometry;
  material: MeshStandardMaterial;
} {
  const { geometry, material: dull } = usePropMesh(id);
  const material = useDisposable(useMemo(() => gilded(dull), [dull]));
  return { geometry, material };
}
