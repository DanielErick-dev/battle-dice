"use client";

import { useMemo } from "react";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { Flames as LivingFlames } from "@/features/characters/akane/Flames";
import { Embers } from "./Embers";

/** A flame's width, in world units, and how far under its spot it is rooted (the spots were set for a round glow). */
const WIDTH = 0.42;
const ROOT = 0.3;

/** Torch, candle and fire-basket flames: tongues of fire licking out of step, all in one draw, shedding embers. */
export function Flames({ flames }: { flames: readonly Vec3[] }) {
  const tongues = useMemo(
    () => flames.map(([x, y, z], index) => ({ at: [x, y - ROOT, z] as const, width: WIDTH, seed: (index * 0.37) % 1 })),
    [flames],
  );
  return (
    <>
      <LivingFlames flames={tongues} />
      <Embers fires={flames} />
    </>
  );
}
