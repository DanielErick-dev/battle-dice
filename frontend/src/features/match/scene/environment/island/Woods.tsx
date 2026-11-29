"use client";

import { useEffect, useMemo } from "react";
import { floatCopy } from "@/features/characters/core/floatCopy";
import { PROP_HEIGHT, usePropMesh, type PropId } from "@/features/characters/core/props";
import { Instances, type Placed } from "../shared/Instances";
import { useWind } from "../shared/wind";

/** A prop's mesh stood on its base and one unit tall, so an instance's size is its height. */
function useUnitProp(id: PropId) {
  const { geometry, material } = usePropMesh(id);
  const unit = useMemo(() => {
    const copy = floatCopy(geometry);
    copy.computeBoundingBox();
    const box = copy.boundingBox!;
    copy.translate(0, -box.min.y, 0).scale(1 / PROP_HEIGHT, 1 / PROP_HEIGHT, 1 / PROP_HEIGHT);
    return copy;
  }, [geometry]);
  useEffect(() => () => unit.dispose(), [unit]);
  return { geometry: unit, material };
}

/** Pines (PROPS.islandPine) and, here and there, a few pines on a rocky knoll (islandRockyTree). */
export function Woods({ trees, groves }: { trees: readonly Placed[]; groves: readonly Placed[] }) {
  const pine = useUnitProp("islandPine");
  const grove = useUnitProp("islandRockyTree");
  const pineLow = useUnitProp("islandPineLow");
  const groveLow = useUnitProp("islandRockyTreeLow");
  // Their crowns sway in the wind (the trunk's foot stays put); `sway` is in world units at the very top.
  const pineSway = useWind(pine.material, { sway: 0.55, height: 1 });
  const groveSway = useWind(grove.material, { sway: 0.35, height: 1 });
  return (
    <group>
      <Instances
        name="pinheiros"
        geometry={pine.geometry}
        low={pineLow.geometry}
        material={pineSway}
        items={trees}
        shadows
      />
      <Instances
        name="árvores do penhasco"
        geometry={grove.geometry}
        low={groveLow.geometry}
        material={groveSway}
        items={groves}
        shadows
      />
    </group>
  );
}
