"use client";

import { Line } from "@react-three/drei";
import { useMemo } from "react";
import {
  BoxGeometry,
  CylinderGeometry,
  MeshStandardMaterial,
  QuadraticBezierCurve3,
  Vector3,
  type Object3D,
} from "three";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { Instances, type Placed } from "../shared/Instances";
import type { BridgeSpan } from "./scatter";

/** Top of a bridge's deck: under the stones' feet (see TileMesh), so they rest on the planks. */
const DECK_TOP = -0.16;
const PLANKS_PER_STEP = 5;
const plankGeometry = new BoxGeometry(2.1, 0.08, 0.36);
const woodMaterial = new MeshStandardMaterial({ color: "#4a3626", roughness: 0.85, flatShading: true });
const POST_LENGTH = 1.2;
const bridgePostGeometry = new CylinderGeometry(0.07, 0.08, POST_LENGTH, 6);
/** Pillars are posts stretched down to the stream bed, this much thicker. */
const PILLAR_GIRTH = 1.7;
const ROPE_COLOR = "#7a6c58";
/** How far a rope hangs at its control point, and how many straight bits draw its curve. */
const ROPE_SAG = 0.18;
const ROPE_STEPS = 20;

/** Wooden planks under the stones where the trail crosses the stream, on pillars, posts each side and a rope rail. */
export function Bridges({
  spans,
  pillars,
}: {
  spans: readonly BridgeSpan[];
  /** Where pillars stand in the water and how deep their foot is (see bridgePillars). */
  pillars: readonly { x: number; z: number; foot: number }[];
}) {
  const { planks, posts, ropes, stretch } = useMemo(() => {
    const planks: Placed[] = [];
    const posts: Placed[] = [];
    // Every rope in one list of separate segments (pairs of points): one draw for them all.
    const ropes: Vector3[] = [];
    spans.forEach(({ from, to }, index) => {
      const [dx, dz] = [to[0] - from[0], to[2] - from[2]];
      const length = Math.hypot(dx, dz) || 1;
      // Planks lie across the way: their long side square to the step.
      const turn = Math.atan2(dx, dz);
      for (let plank = 0; plank < PLANKS_PER_STEP; plank++) {
        const t = (plank + 0.5) / PLANKS_PER_STEP;
        planks.push({
          x: from[0] + dx * t,
          y: DECK_TOP - 0.04 + (plank % 2) * 0.012,
          z: from[2] + dz * t,
          size: 1,
          turn,
          tilt: 0,
        });
      }
      for (const side of [-1, 1]) {
        const offset = (point: Vec3): Vec3 => [
          point[0] + (dz / length) * 1.05 * side,
          DECK_TOP,
          point[2] - (dx / length) * 1.05 * side,
        ];
        const [a, b] = [offset(from), offset(to)];
        if (index === 0) posts.push({ x: a[0], y: DECK_TOP, z: a[2], size: 1, turn: 0, tilt: 0 });
        posts.push({ x: b[0], y: DECK_TOP, z: b[2], size: 1, turn: 0, tilt: 0 });
        ropes.push(...ropeSegments(a, b));
      }
    });
    // Drawn with the posts (one draw), each stretched from its foot to the deck.
    const stilts = pillars.map(({ x, z, foot }): Placed => ({
      x,
      y: (foot + DECK_TOP) / 2,
      z,
      size: (DECK_TOP - foot) / POST_LENGTH,
      turn: 0,
      tilt: 0,
    }));
    const stilted = new Set<Placed>(stilts);
    const stretch = (place: Object3D, item: Placed) => {
      if (stilted.has(item)) place.scale.set(PILLAR_GIRTH, item.size, PILLAR_GIRTH);
    };
    return { planks, posts: [...posts, ...stilts], ropes, stretch };
  }, [spans, pillars]);
  return (
    <group>
      <Instances geometry={plankGeometry} material={woodMaterial} items={planks} shadows />
      <Instances geometry={bridgePostGeometry} material={woodMaterial} items={posts} shape={stretch} shadows />
      {ropes.length > 0 && <Line segments points={ropes} color={ROPE_COLOR} lineWidth={2} />}
    </group>
  );
}

/** The sagging rope between two posts' tops, as pairs of points. */
function ropeSegments(a: Vec3, b: Vec3): Vector3[] {
  const height = DECK_TOP + 0.5;
  const curve = new QuadraticBezierCurve3(
    new Vector3(a[0], height, a[2]),
    new Vector3((a[0] + b[0]) / 2, height - ROPE_SAG, (a[2] + b[2]) / 2),
    new Vector3(b[0], height, b[2]),
  );
  const points = curve.getPoints(ROPE_STEPS);
  return points.slice(1).flatMap((point, index) => [points[index] ?? point, point]);
}
