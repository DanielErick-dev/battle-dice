import { useMemo } from "react";
import { AdditiveBlending, MeshBasicMaterial, MeshStandardMaterial, PointsMaterial, SpriteMaterial } from "three";
import { additiveMaterial } from "../shared/additive";
import { brokenStone } from "../shared/brokenStone";
import { useDisposable, useDisposables } from "../shared/disposal";
import { GLACIER, ICE, useCrackTexture } from "../shared/ice";
import { useSoftDisc } from "../shared/softDisc";

/** The frost slam's geometries and materials, shared by all its pieces and freed with it. */
export function useFrostSlamMaterials() {
  const glow = useSoftDisc();
  const cracks = useCrackTexture();
  const materials = useMemo(
    () => ({
      chunkA: brokenStone(3),
      chunkB: brokenStone(8),
      chunkC: brokenStone(14),
      ice: new MeshStandardMaterial({
        color: "#c4e2f6",
        emissive: "#2f6f9e",
        emissiveIntensity: 0.18,
        roughness: 0.28,
        vertexColors: true,
        flatShading: true,
        transparent: true,
      }),
      // Glacier blue rather than a glow, so the cracks still read on snow.
      frost: new MeshBasicMaterial({
        map: cracks,
        color: GLACIER,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
      wave: additiveMaterial({ color: ICE }),
      glow: new SpriteMaterial({
        map: glow,
        color: GLACIER.clone().lerp(ICE, 0.5),
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      dust: new PointsMaterial({
        map: glow,
        color: ICE,
        size: 0.045,
        transparent: true,
        depthWrite: false,
      }),
    }),
    [cracks, glow],
  );
  useDisposables(materials);
  // Each sprite fades on its own, so the flash gets its own copy of the glow.
  const flash = useDisposable(useMemo(() => materials.glow.clone(), [materials]));
  return { ...materials, flash };
}
