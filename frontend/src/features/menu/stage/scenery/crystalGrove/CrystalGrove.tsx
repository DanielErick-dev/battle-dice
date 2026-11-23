"use client";

import { preloadProps } from "@/features/characters/core/props";
import { MeshyStage } from "../kit/MeshyStage";

preloadProps(["fairyHollow"]);

/** The Crystal Fairy's stage: the Meshy aurora crystal hollow, her in the middle of its floor. */
export function CrystalGrove() {
  return <MeshyStage prop="fairyHollow" fit={{ height: 1.45, floor: 0.35, centreZ: 0.1 }} />;
}
