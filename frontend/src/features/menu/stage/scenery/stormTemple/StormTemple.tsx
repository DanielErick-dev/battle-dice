"use client";

import { preloadProps } from "@/features/characters/core/props";
import { MeshyStage } from "../kit/MeshyStage";

preloadProps(["monkShrine"]);

/** The Elder Monk's stage: the Meshy tempest shrine, him in the middle of its golden circle. */
export function StormTemple() {
  return <MeshyStage prop="monkShrine" fit={{ height: 1.4, floor: 0.39, centreZ: 0.08 }} />;
}
