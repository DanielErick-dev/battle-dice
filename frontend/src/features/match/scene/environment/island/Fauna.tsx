"use client";

import { useGLTF } from "@react-three/drei";
import { PROPS } from "@/features/characters/core/props";

/** Starts fetching the animals' models; only the island has them, so the other maps never download them. */
export function preloadFauna(): void {
  useGLTF.preload(PROPS.islandBat);
  useGLTF.preload(PROPS.islandCrow);
  useGLTF.preload(PROPS.islandCrowFlight);
}
