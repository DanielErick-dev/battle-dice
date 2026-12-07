"use client";

import { useEffect } from "react";
import { DataTexture, LinearFilter, RedFormat, UnsignedByteType } from "three";
import { atmosphere } from "../../atmosphere/atmosphereState";
import { mistPockets } from "./mistPockets";
import { tileSlab, type Vec3 } from "@/features/shared/board/boardLayout";
import { lampGlow, paintLampPools } from "../shared/lampGlow";
import { paintGroundContact, type ContactSpot } from "../shared/groundContact";
import { LANDMARK_RADIUS } from "./landmarks";
import type { LanternSpot } from "./scatter";
import type { IslandShape } from "./terrain";

/** How far round a lamp its light falls on the ground. */
const LAMP_POOL_RADIUS = 2.2;

/** Lights the ground, road and slabs round every lamp post (see lampGlow) while the island is shown. */
export function useLampPools(lanterns: readonly LanternSpot[], shape: IslandShape) {
  useEffect(() => {
    const [width, depth] = [shape.halfWidth * 2.3, shape.halfDepth * 2.3];
    const bounds = { minX: -width / 2, minZ: shape.centerZ - depth / 2, width, depth };
    const map = paintLampPools(
      lanterns.map(({ pool }) => pool),
      bounds,
      LAMP_POOL_RADIUS,
    );
    lampGlow.lampGlowMap.value = map;
    lampGlow.lampGlowBounds.value.set(bounds.minX, bounds.minZ, width, depth);
    lampGlow.lampGlowStrength.value = 1;
    return () => {
      lampGlow.lampGlowStrength.value = 0;
      lampGlow.lampGlowMap.value = null;
      map.dispose();
    };
  }, [lanterns, shape]);
}

/** How far round its foot each kind of thing dirties the ground, per unit of its size, and how dark. */
export const CONTACT = {
  tree: { reach: 0.28, strength: 0.75 },
  grove: { reach: 0.32, strength: 0.8 },
  rock: { reach: 2.2, strength: 0.85 },
  lamp: { reach: 0.55, strength: 0.6 },
  bench: { reach: 0.9, strength: 0.5 },
  landmark: { reach: LANDMARK_RADIUS * 1.15, strength: 0.7 },
};

/** Grimes the ground round everything planted in it and round the road's slabs (see groundContact). */
export function useGroundContact(shape: IslandShape, trail: readonly Vec3[], spots: readonly ContactSpot[]) {
  useEffect(() => {
    const [width, depth] = [shape.halfWidth * 2.3, shape.halfDepth * 2.3];
    const bounds = { minX: -width / 2, minZ: shape.centerZ - depth / 2, width, depth };
    const slabs = trail.flatMap((_, index) => {
      const slab = tileSlab(trail, index);
      return slab ? [slab.outline] : [];
    });
    const map = paintGroundContact(spots, slabs, bounds);
    lampGlow.groundContactMap.value = map;
    lampGlow.groundContactStrength.value = 1;
    return () => {
      lampGlow.groundContactStrength.value = 0;
      lampGlow.groundContactMap.value = null;
      map.dispose();
    };
  }, [shape, trail, spots]);
}

/** Lets the low mist pool in the island's hollows and over its stream (see mistPockets) while the island is shown. */
export function useMistPockets(shape: IslandShape) {
  useEffect(() => {
    const { cells, size, bounds } = mistPockets(shape);
    const map = new DataTexture(cells, size, size, RedFormat, UnsignedByteType);
    map.magFilter = map.minFilter = LinearFilter;
    map.needsUpdate = true;
    atmosphere.pocketMap = map;
    atmosphere.pocketBounds.set(...bounds);
    return () => {
      atmosphere.pocketMap = null;
      map.dispose();
    };
  }, [shape]);
}
