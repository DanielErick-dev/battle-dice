"use client";

import { useMemo, type RefObject } from "react";
import { ConeGeometry, MeshStandardMaterial, type BufferGeometry, type Object3D } from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { centreLine } from "./centreLine";
import { firelight, hellFires } from "./hellFires";
import { HellFires } from "./FireSprites";
import { LavaLake } from "./LavaLake";
import { withMoltenRock, withOldBone } from "./molten";
import { hellLand, hellSpires, type Spire } from "./hellLand";
import { noise } from "../../environment/island/terrainNoise";
import { Placements } from "./Placements";
import { hellRibs, ribGeometry, type Rib } from "./ribs";

/** How far the land runs on past the first and last tiles. */
const PAST = 2.4;

/**
 * Hell: a broad shelf of cracked basalt over the lava, spikes of rock round it, a giant's ribs arching over the way.
 * `presence` is how far the track has risen: its lava and fires burn as long as anyone is down there, whoever plays.
 */
export function InfernalLand({ positions, presence }: { positions: readonly Vec3[]; presence: RefObject<number> }) {
  const { line, fires, land, spires, ribs, spike, rib } = useMemo(() => {
    const line = centreLine(positions, PAST);
    const fires = hellFires(line, positions);
    return {
      line,
      fires,
      land: hellLand(line, positions, (x, z) => firelight(fires, x, z)),
      spires: hellSpires(line, positions),
      ribs: hellRibs(line, positions),
      spike: spikeGeometry(),
      rib: ribGeometry(),
    };
  }, [positions]);
  const rock = useMemo(() => withMoltenRock(new MeshStandardMaterial({ color: "#3a3431", roughness: 0.95 })), []);
  const bone = useMemo(() => withOldBone(new MeshStandardMaterial({ color: "#b5a68c", roughness: 0.75 })), []);
  useDisposables(useMemo(() => [land, spike, rib], [land, spike, rib]));
  useDisposables(useMemo(() => [rock, bone], [rock, bone]));

  return (
    <group name="inferno">
      <LavaLake line={line} presence={presence} />
      <mesh geometry={land} material={rock} castShadow receiveShadow />
      <Placements geometry={spike} material={rock} items={spires} place={standSpire} />
      <Placements geometry={rib} material={bone} items={ribs} place={standRib} />
      <HellFires fires={fires} presence={presence} />
    </group>
  );
}

/** A crooked crag one unit tall on its foot: ridged, notched into ledges, its tip pulled aside. */
function spikeGeometry(): BufferGeometry {
  const sides = 16;
  const geometry = new ConeGeometry(1, 1, sides, 14);
  geometry.translate(0, 0.5, 0);
  const position = geometry.getAttribute("position");
  for (let index = 0; index < position.count; index++) {
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
    // Round the cone as a circle in the noise, so it closes on itself.
    const round = Math.hypot(x, z) || 1;
    const [cx, cz] = [(x / round) * 1.6 + 9, (z / round) * 1.6 + 9];
    const ridge = noise(cx * 1.7, cz * 1.7 + y * 1.5) - 0.5;
    const ledge = noise(cx + y * 9, cz + 40) - 0.5;
    const girth = 1 + ridge * 0.9 + ledge * 0.45;
    position.setXYZ(index, x * girth + y * y * 0.35, y, z * girth);
  }
  // Without the seam's doubled corners and their texture coordinates the normals come out smooth all round.
  geometry.deleteAttribute("uv");
  geometry.deleteAttribute("normal");
  const whole = mergeVertices(geometry, 1e-4);
  geometry.dispose();
  whole.computeVertexNormals();
  return whole;
}

function standSpire(copy: Object3D, { x, y, z, height, radius, turn, lean }: Spire): void {
  copy.position.set(x, y, z);
  copy.rotation.set(lean, turn, 0);
  copy.scale.set(radius, height, radius);
}

function standRib(copy: Object3D, { x, y, z, turn }: Rib): void {
  copy.position.set(x, y, z);
  copy.rotation.set(0, turn, 0);
}
