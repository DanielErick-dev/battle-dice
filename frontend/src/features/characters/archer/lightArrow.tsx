"use client";

import { useMemo } from "react";
import type { BufferGeometry, MeshStandardMaterial } from "three";
import { fadingMaterial, PROP_HEIGHT, usePropMesh } from "../core/props";
import { useDisposable } from "../shared/disposal";

export const ARROW_LENGTH = 1.25;

interface ArrowMaterials {
  /** The elven arrow's mesh (see PROPS.elvenArrow). */
  geometry: BufferGeometry;
  /** Its own textured material, as modelled, faded with the rest. */
  solid: MeshStandardMaterial;
  fade: (opacity: number) => void;
}

/** The materials of a flight of elven arrows, faded together. */
export function useArrowMaterials(): ArrowMaterials {
  const { geometry, material } = usePropMesh("elvenArrow");
  const solid = useDisposable(
    useMemo(() => {
      const copy = fadingMaterial(material);
      // A see-through two-sided material is drawn twice, and these come by the dozen.
      copy.forceSinglePass = true;
      return copy;
    }, [material]),
  );
  return useMemo(
    () => ({ geometry, solid, fade: (opacity: number) => solid.setValues({ opacity, depthWrite: opacity > 0.5 }) }),
    [geometry, solid],
  );
}

/** One elven arrow along local +Y, centred; a flight's arrows share materials so fading one fades them all. */
export function LightArrow({ materials }: { materials: ArrowMaterials }) {
  return <mesh geometry={materials.geometry} material={materials.solid} scale={ARROW_LENGTH / PROP_HEIGHT} />;
}
