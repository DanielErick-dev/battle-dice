"use client";

import { useMemo } from "react";
import { CylinderGeometry, MeshStandardMaterial, type Object3D } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useDisposables } from "@/features/characters/shared/disposal";
import { REALM_SLAB_HALF_WIDTH } from "@/features/shared/board/realmPath";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { centreLine, type LinePoint } from "./centreLine";
import { Clouds } from "./Clouds";
import { heavenArches, heavenClouds, heavenIslets, WALK_HALF_WIDTH, type Arch, type Islet } from "./heavenPlan";
import { archShapes, balusterShape, ISLET_KINDS, isletShapes, TEMPLE_BEHIND, templeShapes } from "./heavenShapes";
import { withMarble } from "./marble";
import { Placements } from "./Placements";
import { sweep } from "./ribbon";
import { groundPhoto } from "../../environment/island/groundTextures";

/** How far the promenade runs on past the first and last tiles. */
const PAST = 3.2;
const THICKNESS = 0.45;
const RAIL_HEIGHT = 0.55;
/** A baluster under the rail every this many points of the line. */
const BALUSTER_EVERY = 2;

/** Heaven: a broad marble promenade climbing through the clouds, arches over it, from a domed temple. */
export function CelestialWalk({ positions }: { positions: readonly Vec3[] }) {
  const plan = useMemo(() => {
    const line = centreLine(positions, PAST);
    return {
      arches: heavenArches(line, positions),
      islets: heavenIslets(line, positions),
      puffs: heavenClouds(line),
      balusters: line.filter((_, index) => index % BALUSTER_EVERY === 0).flatMap(balusterPair),
      temple: templeSpot(line),
      walk: walkShapes(line),
    };
  }, [positions]);
  const shapes = useMemo(() => ({ arch: archShapes(), temple: templeShapes() }), []);
  const islet = useMemo(() => isletShapes(), []);
  const baluster = useMemo(() => balusterShape(RAIL_HEIGHT), []);
  const marble = useMemo(() => withMarble(new MeshStandardMaterial({ color: "#eceae6", roughness: 0.34 })), []);
  const gold = useMemo(
    () =>
      new MeshStandardMaterial({
        color: "#e0b254",
        roughness: 0.3,
        metalness: 0.95,
        emissive: "#6a4a10",
        emissiveIntensity: 0.18,
      }),
    [],
  );
  const leaf = useMemo(() => new MeshStandardMaterial({ color: "#3c5a2a", roughness: 0.95 }), []);
  const grass = useMemo(
    () =>
      new MeshStandardMaterial({
        color: "#d9ffb0",
        map: groundPhoto("/textures/ground/grass.webp", true),
        roughness: 1,
      }),
    [],
  );
  const byKind = useMemo(
    () =>
      ISLET_KINDS.map((kind, own) => ({ kind, items: plan.islets.filter((_, at) => at % ISLET_KINDS.length === own) })),
    [plan],
  );
  useDisposables(plan.walk);
  useDisposables(
    useMemo(() => [islet.rock, islet.lawn, ...ISLET_KINDS.flatMap((kind) => Object.values(islet[kind]))], [islet]),
  );
  useDisposables(
    useMemo(() => [...Object.values(shapes).flatMap((pair) => [pair.marble, pair.gold]), baluster], [shapes, baluster]),
  );
  useDisposables(useMemo(() => [marble, gold, leaf, grass], [marble, gold, leaf, grass]));

  return (
    <group name="céu">
      <mesh geometry={plan.walk.marble} material={marble} castShadow receiveShadow />
      <mesh geometry={plan.walk.gold} material={gold} receiveShadow />
      <Placements geometry={baluster} material={marble} items={plan.balusters} place={stand} shadows={false} />
      <Placements geometry={shapes.arch.marble} material={marble} items={plan.arches} place={stand} />
      <Placements geometry={shapes.arch.gold} material={gold} items={plan.arches} place={stand} />
      <Placements geometry={islet.rock} material={marble} items={plan.islets} place={floatIslet} />
      <Placements geometry={islet.lawn} material={grass} items={plan.islets} place={floatIslet} />
      {byKind.map(({ kind, items }) => {
        const { marble: stone, ...rest } = islet[kind];
        return (
          <group key={kind}>
            <Placements geometry={stone} material={marble} items={items} place={floatIslet} />
            {"gold" in rest && <Placements geometry={rest.gold} material={gold} items={items} place={floatIslet} />}
            {"green" in rest && <Placements geometry={rest.green} material={leaf} items={items} place={floatIslet} />}
          </group>
        );
      })}
      <mesh geometry={shapes.temple.marble} material={marble} position={plan.temple} castShadow receiveShadow />
      <mesh geometry={shapes.temple.gold} material={gold} position={plan.temple} castShadow />
      <Clouds puffs={plan.puffs} />
    </group>
  );
}

/** The floor and its rails, and the gold inlaid along the tiles and the edges, swept along the way. */
function walkShapes(line: readonly LinePoint[]) {
  const edge = WALK_HALF_WIDTH;
  const floor = sweep(line, [
    [edge - 0.3, -THICKNESS],
    [edge, -0.16],
    [edge, 0],
    [-edge, 0],
    [-edge, -0.16],
    [0.3 - edge, -THICKNESS],
  ]);
  const rail = (across: number) =>
    sweep(line, [
      [across + 0.12, RAIL_HEIGHT],
      [across + 0.12, RAIL_HEIGHT + 0.1],
      [across - 0.12, RAIL_HEIGHT + 0.1],
      [across - 0.12, RAIL_HEIGHT],
    ]);
  // Round landings at both ends, so it never stops on a straight cut.
  const landing = (point: LinePoint | undefined) =>
    new CylinderGeometry(edge, edge - 0.3, THICKNESS, 40).translate(
      point?.x ?? 0,
      (point?.y ?? 0) - THICKNESS / 2 - 0.005,
      point?.z ?? 0,
    );
  const inlay = (across: number, half: number) =>
    sweep(line, [
      [across + half, 0.012],
      [across - half, 0.012],
    ]);
  const bare = [floor, rail(edge - 0.14), rail(0.14 - edge), landing(line[0]), landing(line.at(-1))];
  bare.forEach((part) => part.deleteAttribute("uv"));
  const beside = REALM_SLAB_HALF_WIDTH.celestial + 0.22;
  const bands = [inlay(beside, 0.07), inlay(-beside, 0.07), inlay(edge - 0.45, 0.04), inlay(0.45 - edge, 0.04)];
  const shapes = { marble: mergeGeometries(bare), gold: mergeGeometries(bands) };
  [...bare, ...bands].forEach((part) => part.dispose());
  return shapes;
}

function balusterPair({ x, y, z, wayX, wayZ }: LinePoint): Arch[] {
  const at = WALK_HALF_WIDTH - 0.14;
  return [at, -at].map((across) => ({ x: x + wayZ * across, y, z: z - wayX * across, turn: 0 }));
}

/** Behind where the way begins, on its own line. */
function templeSpot(line: readonly LinePoint[]): Vec3 {
  const [first] = line;
  if (!first) return [0, 0, 0];
  const back = TEMPLE_BEHIND - PAST;
  return [first.x - first.wayX * back, first.y, first.z - first.wayZ * back];
}

function stand(copy: Object3D, { x, y, z, turn }: Arch): void {
  copy.position.set(x, y, z);
  copy.rotation.set(0, turn, 0);
}

function floatIslet(copy: Object3D, { x, y, z, radius, turn }: Islet): void {
  copy.position.set(x, y, z);
  copy.rotation.set(0, turn, 0);
  copy.scale.setScalar(radius);
}
