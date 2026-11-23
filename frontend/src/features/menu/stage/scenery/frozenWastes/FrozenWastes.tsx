"use client";

import { preloadProps, useFittedProp } from "@/features/characters/core/props";

/** The Meshy frozen rune altar, the whole stage: its open floor (half way up) under his feet, its circle's middle at his. */
const ALTAR = { height: 1.9, floor: 0.52, centreX: 0.05, centreZ: -0.13 };

preloadProps(["frozenAltar"]);

/** Bjorn's stage in place of the rune pedestal; origin on the floor. */
export function FrozenWastes() {
  const altar = useFittedProp("frozenAltar");
  return (
    <mesh
      geometry={altar.geometry}
      material={altar.material}
      position={[-ALTAR.height * ALTAR.centreX, -ALTAR.height * ALTAR.floor, -ALTAR.height * ALTAR.centreZ]}
      scale={ALTAR.height}
      castShadow
      receiveShadow
    />
  );
}
