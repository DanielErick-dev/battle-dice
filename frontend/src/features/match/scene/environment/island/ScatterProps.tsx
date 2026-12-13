"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  type BufferGeometry,
  Color,
  type InstancedMesh,
  type Material,
  type MeshStandardMaterial,
  Object3D,
} from "three";
import { withWetness } from "@/features/shared/three/wetness";
import { withWind } from "../shared/wind";
import { useChunkLod } from "../shared/lod";
import { copyStretch, copyTint } from "../shared/variation";
import { chunked } from "../shared/chunks";
import { useFittedProp, type PropId } from "@/features/characters/core/props";
import { SCATTER_SWAPS } from "./propSwaps";

/** Props whose petals glow faintly at night, lit by their own colours. */
const GLOWING: ReadonlySet<PropId> = new Set(["shadowFlower", "nebulaBloom", "islandGlowcaps"]);
/** Light stand-ins drawn for far-away chunks (see useChunkLod). */
const LOW_PROPS: Partial<Record<PropId, PropId>> = {
  islandRock: "islandRockLow",
  islandShrub: "islandShrubLow",
  shadowFlower: "shadowFlowerLow",
  nebulaBloom: "nebulaBloomLow",
  islandDeadTree: "islandDeadTreeLow",
  islandMossyRocks: "islandMossyRocksLow",
  islandPine: "islandPineLow",
};

/** Stone whose own colours double as its relief (the Meshy rocks have no normal map), and how deep. */
const RELIEF: Partial<Record<PropId, number>> = { islandRock: 3, islandMossyRocks: 2.5 };

/** Plants sway in the shared wind; how far their tops move (rocks and houses stay still). */
const SWAYING: Partial<Record<PropId, number>> = {
  islandShrub: 0.18,
  shadowFlower: 0.22,
  nebulaBloom: 0.22,
  islandPine: 0.5,
  // As the shrubs': one shared program (the dead trees stand only in the middle stretch, often off screen at load).
  islandDeadTree: 0.18,
};

/** Plants shaded at the root by their own leaves (see withWind's rootShade), so they sit in the ground. */
const ROOT_SHADE: Partial<Record<PropId, number>> = { islandShrub: 0.6, shadowFlower: 0.4, nebulaBloom: 0.4 };
/** Meshy's leaves come out a saturated mint: muted towards the meadow's olive green. */
const TONE: Partial<Record<PropId, Color>> = { islandShrub: new Color(0.7, 0.74, 0.52) };

type ScatterItem = { piece: string; x: number; y: number; z: number; turn: number; scale: number };

/** Every copy of one Meshy prop among the countryside pieces (see SCATTER_SWAPS), in a single draw. */
export function ScatterProps({ prop, items }: { prop: PropId; items: readonly ScatterItem[] }) {
  const model = useFittedProp(prop);
  // Always loaded (hooks can't be conditional); props without a stand-in reuse their own model.
  const low = useFittedProp(LOW_PROPS[prop] ?? prop);
  const material = useMemo(() => scatterMaterial(prop, model.material), [prop, model.material]);
  useEffect(() => () => void (material !== model.material && material.dispose()), [material, model.material]);
  const groups = useMemo(() => chunked(items), [items]);
  return (
    <>
      {groups.map((group, index) => (
        <ScatterChunk
          key={index}
          name={prop}
          geometry={model.geometry}
          low={LOW_PROPS[prop] ? low.geometry : null}
          material={material}
          items={group}
          // Glowing plants give light, not shade; small and many, their shadows only cost a second draw.
          shadows={!GLOWING.has(prop)}
          tone={TONE[prop]}
        />
      ))}
    </>
  );
}

/** A copy of the prop's material: wet in the rain, or swaying in the wind and/or glowing. */
function scatterMaterial(prop: PropId, source: MeshStandardMaterial): MeshStandardMaterial {
  const sway = SWAYING[prop];
  const glowing = GLOWING.has(prop);
  // Rocks shine when it rains (on a copy: the fitted prop's material is shared).
  if (!sway && !glowing) {
    const stone = source.clone();
    const relief = RELIEF[prop];
    if (relief && stone.map) {
      stone.bumpMap = stone.map;
      stone.bumpScale = relief;
    }
    return withWetness(stone, 1.1);
  }
  const copy = sway ? withWind(source, { sway, height: 1, rootShade: ROOT_SHADE[prop] }) : source.clone();
  if (glowing) {
    copy.emissiveMap = copy.map;
    copy.emissive = new Color("#ffffff");
    copy.emissiveIntensity = 0.55;
  }
  return copy;
}

/** One square of the map's copies of a scattered prop (see chunked), culled on its own. */
function ScatterChunk({
  name,
  geometry,
  low,
  material,
  items,
  shadows,
  tone,
}: {
  name: string;
  geometry: BufferGeometry;
  low: BufferGeometry | null;
  material: Material;
  items: readonly ScatterItem[];
  shadows: boolean;
  tone?: Color;
}) {
  const mesh = useRef<InstancedMesh>(null);
  useChunkLod(mesh, items, geometry, low);
  useLayoutEffect(() => {
    const current = mesh.current;
    if (!current) return;
    const transform = new Object3D();
    const tint = new Color();
    items.forEach((item, index) => {
      const height = item.scale * (SCATTER_SWAPS[item.piece]?.heightPerScale ?? 0.3);
      // Sunk a little so a bumpy base never shows a gap over the slope.
      transform.position.set(item.x, item.y - height * 0.06, item.z);
      transform.rotation.set(0, item.turn, 0);
      // No two copies alike: each a little wider or narrower, lighter or darker.
      const [wide, deep] = copyStretch(item.x, item.z);
      transform.scale.set(height * wide, height, height * deep);
      transform.updateMatrix();
      current.setMatrixAt(index, transform.matrix);
      copyTint(item.x, item.z, tint);
      current.setColorAt(index, tone ? tint.multiply(tone) : tint);
    });
    current.instanceMatrix.needsUpdate = true;
    if (current.instanceColor) current.instanceColor.needsUpdate = true;
    current.computeBoundingSphere();
  }, [items, tone]);
  return (
    <instancedMesh
      key={items.length}
      name={name}
      ref={mesh}
      args={[geometry, material, items.length]}
      castShadow={shadows}
      receiveShadow
    />
  );
}
