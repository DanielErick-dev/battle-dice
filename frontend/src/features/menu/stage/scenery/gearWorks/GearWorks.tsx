"use client";

import { preloadProps } from "@/features/characters/core/props";
import { MeshyStage } from "../kit/MeshyStage";

preloadProps(["cronosObservatory"]);

/** Cronos's stage: the Meshy clockwork observatory, him in the middle of its floor. */
export function GearWorks() {
  return <MeshyStage prop="cronosObservatory" fit={{ height: 1.55, floor: 0.29 }} />;
}
