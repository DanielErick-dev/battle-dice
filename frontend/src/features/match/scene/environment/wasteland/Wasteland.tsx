"use client";

import { useMemo } from "react";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { TiledFloor, Vault } from "../shared/Backdrop";
import { ChimneySmoke } from "../shared/ChimneySmoke";
import { Flames } from "../shared/Flames";
import { KitPieces } from "../shared/KitPieces";
import { TrailRoad } from "../shared/TrailRoad";
import { TRAIL_GROUND } from "../shared/trailPlan";
import { useFloorMaps } from "../shared/floorMaps";
import { FallingFlakes } from "../shared/FallingFlakes";
import { Vector3 } from "three";
import { planWasteland } from "./plan";
import { paintCrackedEarth, paintCrackedRoad } from "./textures";

const GROUND_REPEAT = 8;
/** Ash falls from this high over the ruins. */
const ASH_HEIGHT = 8;

export function Wasteland({ trail }: { trail: readonly Vec3[] }) {
  const plan = useMemo(() => planWasteland(trail), [trail]);
  const { minX, maxX, minZ, maxZ } = plan.bounds;
  const [width, depth] = [maxX - minX + 30, maxZ - minZ + 30];
  const [x, z] = [(minX + maxX) / 2, (minZ + maxZ) / 2];
  const ground = useMemo(() => ({ minX: x - width / 2, minZ: z - depth / 2, width, depth }), [x, z, width, depth]);
  useFloorMaps(ground, plan.fires, plan.footprints);
  const ash = useMemo(
    () => ({
      from: new Vector3(minX, TRAIL_GROUND, minZ),
      size: new Vector3(maxX - minX, ASH_HEIGHT, maxZ - minZ),
    }),
    [minX, minZ, maxX, maxZ],
  );

  return (
    <group>
      {/* A low sky of smoke and soot. */}
      <Vault x={x} z={z} radius={Math.max(width, depth) * 1.4} color="#2a201b" />
      <TiledFloor
        x={x}
        z={z}
        width={width}
        depth={depth}
        repeat={GROUND_REPEAT}
        paint={paintCrackedEarth}
        seed={9}
        color="#8a7c6e"
        roughness={1}
        relief={3}
      />
      <TrailRoad trail={trail} heightAt={() => TRAIL_GROUND} paint={paintCrackedRoad} />
      <KitPieces kit="wasteland" items={plan.pieces} />
      <KitPieces kit="wasteland" items={plan.wrecks} tint="#7a5a44" />
      <Flames flames={plan.fires} />
      <ChimneySmoke chimneys={plan.fires} />
      <FallingFlakes
        name="cinza caindo"
        from={ash.from}
        size={ash.size}
        density={0.07}
        color="#9d948b"
        fall={0.45}
        flake={40}
      />
    </group>
  );
}
