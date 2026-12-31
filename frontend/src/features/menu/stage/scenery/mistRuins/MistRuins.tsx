"use client";

import { preloadProps, useFittedProp } from "@/features/characters/core/props";
import { useStruck } from "../kit/struck";
import type { SceneryProps } from "../types";
import { Bats } from "./Bats";
import { Gateway } from "./Gateway";
import { WAKES_AT } from "./haunting";
import { Shades } from "./Shades";
import { Wisps } from "./Wisps";

/** The Meshy graveyard portal, the whole stage: its round dais (a fifth of the way up) sunk and centred under his feet. */
const PORTAL = { height: 1.65, floor: 0.2, centreZ: 0.05 };

preloadProps(["graveyardPortal"]);

/** The Shadow Warden's stage in place of the rune pedestal; origin on the floor. */
export function MistRuins({ intro, introSeconds }: SceneryProps) {
  return <Ruins key={intro} introSeconds={introSeconds} />;
}

function Ruins({ introSeconds }: Pick<SceneryProps, "introSeconds">) {
  const struck = useStruck(introSeconds, WAKES_AT);
  const portal = useFittedProp("graveyardPortal");
  return (
    <>
      <Bats />
      <Gateway struck={struck} />
      <Shades struck={struck} />
      <Wisps struck={struck} />
      {/* Moonlight on his front, or his black robes are a hole in the page. */}
      <pointLight position={[-0.7, 1.9, 1.8]} color="#b4cdf5" intensity={9} distance={5} decay={2} />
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
