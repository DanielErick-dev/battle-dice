"use client";

import { preloadProps, useFittedProp } from "@/features/characters/core/props";
import { Bubbles } from "./Bubbles";

/** The Meshy Sunken Temple of Tide, the whole stage: its open floor (nearly half way up) under his feet, centred. */
const TEMPLE = { height: 1.6, floor: 0.46 };

preloadProps(["auricTemple"]);

/** Auric's stage in place of the rune pedestal, bubbles still rising through it; origin on the floor. */
export function SunkenTemple() {
  const temple = useFittedProp("auricTemple");
  return (
    <>
      <Bubbles />
      <mesh
        geometry={temple.geometry}
        material={temple.material}
        position-y={-TEMPLE.height * TEMPLE.floor}
        scale={TEMPLE.height}
        castShadow
        receiveShadow
      />
    </>
  );
}
