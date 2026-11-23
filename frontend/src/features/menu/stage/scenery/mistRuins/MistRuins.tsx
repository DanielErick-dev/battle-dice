"use client";

import { preloadProps, useFittedProp } from "@/features/characters/core/props";
import { Bats } from "./Bats";

/** The Meshy graveyard portal, the whole stage: its round dais (a fifth of the way up) sunk and centred under his feet. */
const PORTAL = { height: 1.65, floor: 0.2, centreZ: 0.05 };

preloadProps(["graveyardPortal"]);

/** The Shadow Warden's stage in place of the rune pedestal; origin on the floor. */
export function MistRuins() {
  const portal = useFittedProp("graveyardPortal");
  return (
    <>
      <Bats />
      <mesh
        geometry={portal.geometry}
        material={portal.material}
        position={[0, -PORTAL.height * PORTAL.floor, -PORTAL.height * PORTAL.centreZ]}
        scale={PORTAL.height}
        castShadow
        receiveShadow
      />
    </>
  );
}
