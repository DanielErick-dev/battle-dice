"use client";

import { useContext, useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  type InstancedMesh,
  MeshStandardMaterial,
  Object3D,
} from "three";
import { seededRandom } from "@/game/domain/core/random";
import { LowDetailContext } from "../shared/detail";
import type { Placed } from "../shared/Instances";
import { useWind } from "../shared/wind";
import { noise } from "./terrainNoise";

/** At most this many flowers (fewer on low), and the share of edge clumps and of meadow-patch tufts that get one. */
const MAX_FLOWERS = 520;
const MAX_FLOWERS_LOW = 140;
const EDGE_SHARE = 0.45;
const MEADOW_PATCH = 0.68;
/** Muted night colours: bone white, faded violet, old blood, cold blue. */
const PETALS = ["#d6cfbd", "#a995c9", "#7c2a35", "#56639e", "#c7b46a"].map((hex) => new Color(hex));
const PETAL_COUNT = 5;
const HEAD_RADIUS = 0.075;

/** A thin stem rising to 1 with a flat star of petals on top; stem dark, petals white (tinted per flower). */
function flowerGeometry(): BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const stem = 0.012;
  positions.push(-stem, 0, 0, stem, 0, 0, -stem * 0.6, 1, 0.04, stem * 0.6, 1, 0.04);
  for (let index = 0; index < 4; index++) colors.push(0.12, 0.16, 0.1);
  indices.push(0, 1, 2, 1, 3, 2);
  const centre = positions.length / 3;
  positions.push(0, 1.02, 0.04);
  colors.push(0.9, 0.75, 0.35);
  for (let index = 0; index < PETAL_COUNT * 2; index++) {
    const angle = (index / (PETAL_COUNT * 2)) * Math.PI * 2;
    const reach = index % 2 === 0 ? HEAD_RADIUS : HEAD_RADIUS * 0.35;
    positions.push(Math.cos(angle) * reach, 1 + (index % 2 === 0 ? 0.02 : 0.03), 0.04 + Math.sin(angle) * reach);
    colors.push(1, 1, 1);
    indices.push(centre, centre + 1 + index, centre + 1 + ((index + 1) % (PETAL_COUNT * 2)));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const flower = flowerGeometry();
const flowerMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: DoubleSide });

/** Small wild flowers among the tall grass at the green's edges and in patches of the meadows, in a single draw. */
export function WildFlowers({ tufts, edges }: { tufts: readonly Placed[]; edges: readonly Placed[] }) {
  const low = useContext(LowDetailContext);
  const material = useWind(flowerMaterial, { sway: 0.22, height: 1, trodden: true, thinFar: true });
  const mesh = useRef<InstancedMesh>(null);
  const flowers = useMemo(() => {
    const random = seededRandom(613);
    const spots = [
      ...edges.filter(() => random() < EDGE_SHARE),
      ...tufts.filter((tuft) => noise(tuft.x * 0.2 + 51, tuft.z * 0.2) > MEADOW_PATCH),
    ];
    return spots.slice(0, low ? MAX_FLOWERS_LOW : MAX_FLOWERS).map((spot) => ({
      x: spot.x + (random() - 0.5) * 0.4,
      y: spot.y,
      z: spot.z + (random() - 0.5) * 0.4,
      size: 0.22 + random() * 0.2,
      turn: random() * Math.PI * 2,
      tilt: (random() - 0.5) * 0.3,
      color: PETALS[Math.floor(random() * PETALS.length)]!,
    }));
  }, [tufts, edges, low]);
  useLayoutEffect(() => {
    const node = mesh.current;
    if (!node) return;
    const place = new Object3D();
    flowers.forEach((item, index) => {
      place.position.set(item.x, item.y, item.z);
      place.rotation.set(item.tilt, item.turn, 0);
      place.scale.setScalar(item.size);
      place.updateMatrix();
      node.setMatrixAt(index, place.matrix);
      node.setColorAt(index, item.color);
    });
    node.instanceMatrix.needsUpdate = true;
    if (node.instanceColor) node.instanceColor.needsUpdate = true;
    node.computeBoundingSphere();
  }, [flowers]);
  if (flowers.length === 0) return null;
  return (
    <instancedMesh
      key={flowers.length}
      name="flores do campo"
      ref={mesh}
      args={[flower, material, flowers.length]}
      receiveShadow
    />
  );
}
