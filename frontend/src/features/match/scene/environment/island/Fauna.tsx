"use client";

import { preloadProps } from "@/features/characters/core/props";

/** Starts fetching the animals' models; only the island has them, so the other maps never download them. */
export function preloadFauna(): void {
  preloadProps(["islandBat", "islandCrow", "islandCrowFlight"]);
}
