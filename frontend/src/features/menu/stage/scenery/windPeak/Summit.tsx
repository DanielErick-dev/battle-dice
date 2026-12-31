"use client";

import { useMemo } from "react";
import { type BufferGeometry } from "three";
import { noise } from "@/features/characters/shared/hash";
import { useDisposables } from "@/features/characters/shared/disposal";
import { preloadProps, useFittedProp } from "../kit/matchAssets";
import { turned } from "../kit/turned";
import { useWorn } from "../kit/worn";
import { GROUND, SUMMIT } from "./layout";

preloadProps(["islandMossyRocks", "islandRock", "islandRockyTree", "islandShrub"]);

const ROCK = {
  cliff: {
    color: "#565c58",
    roughness: 0.95,
    wear: { grime: "#33481f", covered: 0.5, patch: 0.32, grain: 0.05, depth: 0.9, mirrors: 0.3 },
  },
} as const;

/** From the middle of the summit out to its lip, then down the cliffs, in under them and to nothing. */
const PROFILE = [
  [0.001, 0],
  [0.9, 0],
  [1.3, 0.01],
  [SUMMIT - 0.12, -0.005],
  [SUMMIT, -0.06],
  [SUMMIT + 0.05, -0.2],
  [SUMMIT - 0.08, -0.38],
  [SUMMIT - 0.02, -0.52],
  [SUMMIT - 0.3, -0.8],
  [SUMMIT - 0.42, -1.0],
  [SUMMIT - 0.8, -1.4],
  [0.35, -1.9],
  [0.001, -2.2],
] as const;

/** Rocks heaped round the corners: which model, where, how tall and which way round. */
const HEAPS = [
  ["islandMossyRocks", -1.36, 0.8, 0.26, 0.4],
  ["islandMossyRocks", -0.46, 1.3, 0.16, 2.2],
  ["islandMossyRocks", -1.5, 0.36, 0.26, 4.1],
  ["islandRock", -1.52, -0.42, 0.34, 1.1],
  ["islandMossyRocks", -0.62, -1.24, 0.3, 3.4],
  ["islandRock", 0.42, -1.36, 0.36, 5.2],
  ["islandMossyRocks", 1.5, -0.3, 0.26, 0.9],
  ["islandMossyRocks", 0.8, 1.2, 0.16, 5.5],
  ["islandShrub", 1.42, -0.62, 0.24, 1.4],
  ["islandShrub", -0.24, 1.36, 0.11, 0.2],
  ["islandShrub", 0.1, -1.36, 0.22, 2.9],
  ["islandRockyTree", 1.42, -1.05, 1.15, 0.7],
] as const;

/** The mountain's top: worn cliffs with moss over them, and rocks, brush and one pine on its rim. */
export function Summit() {
  const { cliff } = useWorn(ROCK);
  const rock = useMemo(() => cragged(), []);
  useDisposables(rock);
  const heaps = {
    islandMossyRocks: useFittedProp("islandMossyRocks"),
    islandRock: useFittedProp("islandRock"),
    islandShrub: useFittedProp("islandShrub"),
    islandRockyTree: useFittedProp("islandRockyTree"),
  };
  return (
    <>
      <mesh geometry={rock} material={cliff} position-y={GROUND} castShadow receiveShadow />
      {HEAPS.map(([id, x, z, height, turn], index) => (
        <mesh
          key={index}
          geometry={heaps[id].geometry}
          material={heaps[id].material}
          position={[x, GROUND - height * 0.08, z]}
          rotation-y={turn}
          scale={height}
          castShadow
          receiveShadow
        />
      ))}
    </>
  );
}

/** The lathed peak broken into buttresses and ledges; its top stays level enough to stand on. */
function cragged(): BufferGeometry {
  const rock = turned(PROFILE, 120);
  const at = rock.getAttribute("position");
  for (let index = 0; index < at.count; index++) {
    const [x, y, z] = [at.getX(index), at.getY(index), at.getZ(index)];
    const out = Math.hypot(x, z);
    if (out < 1.0) continue;
    const turn = Math.atan2(z, x);
    const rough = Math.min(1, (out - 1) / 0.5);
    const buttress = ridges(turn, y) * (y < -0.1 ? 0.2 : 0.05) * rough;
    at.setXYZ(index, x * (1 + buttress), y + 0.03 * rough * lumps(turn * 9, out * 6), z * (1 + buttress));
  }
  rock.computeVertexNormals();
  return rock;
}

/** -1 to 1 round the mountain, seamless: a few broad buttresses, broken by smaller ones that shift with height. */
function ridges(turn: number, y: number): number {
  const broad = Math.abs(Math.sin(turn * 3.5 + 0.6)) * 2 - 1;
  const fine = lumps(Math.cos(turn) * 6 + 20, Math.sin(turn) * 6 + y * 4 + 20);
  return broad * 0.45 + fine * 0.75;
}

/** Smoothed value noise, -1 to 1. */
function lumps(x: number, y: number): number {
  const [left, low] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - left, y - low].map((part) => part * part * (3 - 2 * part)) as [number, number];
  const corner = (dx: number, dy: number) => noise((left + dx) * 1.13 + (low + dy) * 7.71);
  const row = (dy: number) => corner(0, dy) * (1 - u) + corner(1, dy) * u;
  return (row(0) * (1 - v) + row(1) * v) * 2 - 1;
}
