"use client";

import { useEffect } from "react";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { paintGroundContact } from "./groundContact";
import { lampGlow, paintLampPools } from "./lampGlow";
import type { Blocker } from "./trailPlan";

/** How far round a fire its warm light falls on the floor; firelight spreads evenly, not along a road. */
const FIRE_POOL_RADIUS = 2.6;
const ROUND = { along: 1, across: 1 };
/** How dark the floor gets right at the foot of what stands on it. */
const FOOT_GRIME = 0.55;

/** Warms the floor round every fire (flickering, see lampGlow) and grimes it round what stands on it, over `bounds`. */
export function useFloorMaps(
  bounds: { minX: number; minZ: number; width: number; depth: number },
  fires: readonly Vec3[],
  footprints: readonly Blocker[],
) {
  const { minX, minZ, width, depth } = bounds;
  useEffect(() => {
    const extent = { minX, minZ, width, depth };
    const pools = paintLampPools(
      fires.map(([x, , z]) => ({ x, z, along: 0 })),
      extent,
      FIRE_POOL_RADIUS,
      ROUND,
    );
    const contact = paintGroundContact(
      footprints.map(({ x, z, radius }) => ({ x, z, radius: radius * 1.3, strength: FOOT_GRIME })),
      [],
      extent,
    );
    lampGlow.lampGlowMap.value = pools;
    lampGlow.groundContactMap.value = contact;
    lampGlow.lampGlowBounds.value.set(minX, minZ, width, depth);
    lampGlow.lampGlowStrength.value = fires.length > 0 ? 1 : 0;
    lampGlow.lampGlowFire.value = 1;
    lampGlow.groundContactStrength.value = 1;
    return () => {
      lampGlow.lampGlowStrength.value = 0;
      lampGlow.lampGlowFire.value = 0;
      lampGlow.groundContactStrength.value = 0;
      lampGlow.lampGlowMap.value = null;
      lampGlow.groundContactMap.value = null;
      pools.dispose();
      contact.dispose();
    };
  }, [minX, minZ, width, depth, fires, footprints]);
}
