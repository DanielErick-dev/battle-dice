"use client";

import { preloadProps } from "@/features/characters/core/props";
import { MeshyStage } from "../kit/MeshyStage";

preloadProps(["arcaneAltar"]);

/** The Flesh Scribe's stage: the Meshy arcane altar, him on its raised blood-circle dais. */
export function Scriptorium() {
  return <MeshyStage prop="arcaneAltar" fit={{ height: 2.2, floor: 0.495, centreX: 0.04, centreZ: 0.02 }} />;
}
