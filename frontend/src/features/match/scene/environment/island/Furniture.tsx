"use client";

import { Sparkles } from "@/features/shared/three/Sparkles";
import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import {
  type BufferGeometry,
  Color,
  type Group,
  type InstancedMesh,
  type Material,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
} from "three";
import { withWetness } from "@/features/shared/three/wetness";
import { withWind } from "../shared/wind";
import { worldSurface } from "../shared/lampGlow";
import { useChunkLod } from "../shared/lod";
import { copyStretch, copyTint } from "../shared/variation";
import { chunked } from "../shared/chunks";
import { Instances } from "../shared/Instances";
import { useFittedProp, type PropId } from "@/features/characters/core/props";
import type { Vec3 } from "@/features/shared/board/boardLayout";

/** How tall a lamp post stands next to the trail: a little over a figure (3). */
const POST_HEIGHT = 3.2;
/** Where the Meshy post's lantern hangs off its arm, as shares of the post's height (measured on the model). */
const LAMP_AT = { x: -0.09, y: 0.72 };
const lampGeometry = new SphereGeometry(0.1, 12, 8);
const LAMP_GLOW = new Color("#fbbf24").multiplyScalar(2.2);
const lampMaterial = new MeshStandardMaterial({ color: "#fff1c1", emissive: LAMP_GLOW.clone(), toneMapped: false });

/**
 * The vintage lamp posts (Meshy) along the road, each with a glowing lamp on its arm turned out by its `turn`:
 * all the posts in one draw and all the lamps in another; their light on the ground is a lamp pool (lampGlow).
 */
export function Lanterns({ spots }: { spots: readonly { at: Vec3; turn: number }[] }) {
  const post = useFittedProp("lanternPost");
  const posts = useRef<InstancedMesh>(null);
  const lamps = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!posts.current || !lamps.current) return;
    const place = new Object3D();
    spots.forEach(({ at: [x, y, z], turn }, index) => {
      place.position.set(x, y, z);
      place.rotation.set(0, turn, 0);
      place.scale.setScalar(POST_HEIGHT);
      place.updateMatrix();
      posts.current!.setMatrixAt(index, place.matrix);
      place.scale.setScalar(1);
      place.translateX(POST_HEIGHT * LAMP_AT.x);
      place.position.y += POST_HEIGHT * LAMP_AT.y;
      place.updateMatrix();
      lamps.current!.setMatrixAt(index, place.matrix);
    });
    for (const mesh of [posts.current, lamps.current]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [spots]);
  // Dimmed by day along with their pools on the ground (worldSurface.worldLamps).
  useFrame(() => void lampMaterial.emissive.copy(LAMP_GLOW).multiplyScalar(worldSurface.worldLamps.value));
  if (spots.length === 0) return null;
  return (
    <group>
      <instancedMesh
        key={`p${spots.length}`}
        ref={posts}
        args={[post.geometry, post.material, spots.length]}
        castShadow
      />
      <instancedMesh key={`l${spots.length}`} ref={lamps} args={[lampGeometry, lampMaterial, spots.length]} />
    </group>
  );
}

const BENCH_LENGTH = 1.37;

/** Wooden benches (Meshy) by the trail. */
export function Benches({ spots }: { spots: readonly { at: Vec3; turn: number }[] }) {
  const bench = useFittedProp("islandBench");
  const size = BENCH_LENGTH / bench.size[0];
  // One instanced draw for every bench on the island.
  const items = useMemo(
    () => spots.map(({ at: [x, y, z], turn }) => ({ x, y, z, turn, tilt: 0, size })),
    [spots, size],
  );
  return <Instances name="bancos" geometry={bench.geometry} material={bench.material} items={items} shadows />;
}

/** Kit pieces drawn as a Meshy model instead: which prop, and how tall. */
export const MESHY_SWAPS: Readonly<Record<string, { prop: PropId; height: number }>> = {
  building_windmill_blue: { prop: "islandWindmill", height: 3.2 },
  // As tall as half a figure: smaller, they were lost on the water.
  "boat-row-small": { prop: "bambooBoat", height: 1.6 },
  campfire_logs: { prop: "campfire", height: 1.4 },
};

/** Countryside kit pieces drawn as a Meshy model, many copies at once: how tall per unit of the piece's scale. */
export const SCATTER_SWAPS: Readonly<Record<string, { prop: PropId; heightPerScale: number }>> = {
  plant_bush: { prop: "islandShrub", heightPerScale: 0.3 },
  plant_bushDetailed: { prop: "islandShrub", heightPerScale: 0.3 },
  plant_bushLarge: { prop: "islandShrub", heightPerScale: 0.36 },
  rock_largeA: { prop: "islandRock", heightPerScale: 0.28 },
  rock_largeC: { prop: "islandRock", heightPerScale: 0.28 },
  rock_largeE: { prop: "islandRock", heightPerScale: 0.28 },
  rock_tallC: { prop: "islandRock", heightPerScale: 0.34 },
  // Variety among the bushes (see coast.ts BUSH_VARIETY).
  rock_small: { prop: "islandRock", heightPerScale: 0.14 },
  tree_young: { prop: "islandPine", heightPerScale: 0.55 },
  flower_shadow: { prop: "shadowFlower", heightPerScale: 0.42 },
  flower_nebula: { prop: "nebulaBloom", heightPerScale: 0.42 },
  glowcaps: { prop: "islandGlowcaps", heightPerScale: 0.3 },
  rocks_mossy: { prop: "islandMossyRocks", heightPerScale: 0.26 },
  // The woods: a mossy log lying long (its height is a fraction of its length) and dead trees taller than a figure.
  log: { prop: "islandDriftwood", heightPerScale: 0.13 },
  tree_dead: { prop: "islandDeadTree", heightPerScale: 0.75 },
  // Our own houses on the kit town's spots, as tall as the kit's (see townPieces.ts) so they fill the same footprint.
};

/** How far round its middle each scattered prop spreads, per unit of its height (a rock: 1.8 wide per 1 tall). */
export const SCATTER_REACH: Partial<Record<PropId, number>> = {
  islandRock: 0.9,
  islandShrub: 0.55,
  islandPine: 0.35,
  shadowFlower: 0.45,
  nebulaBloom: 0.35,
  islandGlowcaps: 0.45,
  islandMossyRocks: 0.95,
  islandDriftwood: 1.8,
  islandDeadTree: 0.55,
};

/** Props whose petals glow faintly at night, lit by their own colours. */
const GLOWING: ReadonlySet<PropId> = new Set(["shadowFlower", "nebulaBloom", "islandGlowcaps"]);
/** Light stand-ins drawn for far-away chunks (see useChunkLod). */
const LOW_PROPS: Partial<Record<PropId, PropId>> = {
  islandRock: "islandRockLow",
  islandShrub: "islandShrubLow",
  islandDeadTree: "islandDeadTreeLow",
  islandMossyRocks: "islandMossyRocksLow",
  islandPine: "islandPineLow",
};

/** Plants sway in the shared wind; how far their tops move (rocks and houses stay still). */
const SWAYING: Partial<Record<PropId, number>> = {
  islandShrub: 0.18,
  shadowFlower: 0.22,
  nebulaBloom: 0.22,
  islandPine: 0.5,
  islandDeadTree: 0.25,
};

type ScatterItem = { piece: string; x: number; y: number; z: number; turn: number; scale: number };

/** Every copy of one Meshy prop among the countryside pieces (see SCATTER_SWAPS), in a single draw. */
export function ScatterProps({ prop, items }: { prop: PropId; items: readonly ScatterItem[] }) {
  const model = useFittedProp(prop);
  // Always loaded (hooks can't be conditional); props without a stand-in reuse their own model.
  const low = useFittedProp(LOW_PROPS[prop] ?? prop);
  const material = useMemo(() => scatterMaterial(prop, model.material), [prop, model.material]);
  useEffect(() => () => void (material !== model.material && material.dispose()), [material, model.material]);
  const groups = useMemo(() => chunked(items), [items]);
  return (
    <>
      {groups.map((group, index) => (
        <ScatterChunk
          key={index}
          name={prop}
          geometry={model.geometry}
          low={LOW_PROPS[prop] ? low.geometry : null}
          material={material}
          items={group}
          // Glowing plants give light, not shade; small and many, their shadows only cost a second draw.
          shadows={!GLOWING.has(prop)}
        />
      ))}
    </>
  );
}

/** A copy of the prop's material: wet in the rain, or swaying in the wind and/or glowing. */
function scatterMaterial(prop: PropId, source: MeshStandardMaterial): MeshStandardMaterial {
  const sway = SWAYING[prop];
  const glowing = GLOWING.has(prop);
  // Rocks shine when it rains (on a copy: the fitted prop's material is shared).
  if (!sway && !glowing) return withWetness(source.clone(), 1.1);
  const copy = sway ? withWind(source, { sway, height: 1 }) : source.clone();
  if (glowing) {
    copy.emissiveMap = copy.map;
    copy.emissive = new Color("#ffffff");
    copy.emissiveIntensity = 0.55;
  }
  return copy;
}

/** One square of the map's copies of a scattered prop (see chunked), culled on its own. */
function ScatterChunk({
  name,
  geometry,
  low,
  material,
  items,
  shadows,
}: {
  name: string;
  geometry: BufferGeometry;
  low: BufferGeometry | null;
  material: Material;
  items: readonly ScatterItem[];
  shadows: boolean;
}) {
  const mesh = useRef<InstancedMesh>(null);
  useChunkLod(mesh, items, geometry, low);
  useLayoutEffect(() => {
    const current = mesh.current;
    if (!current) return;
    const transform = new Object3D();
    const tint = new Color();
    items.forEach((item, index) => {
      const height = item.scale * (SCATTER_SWAPS[item.piece]?.heightPerScale ?? 0.3);
      // Sunk a little so a bumpy base never shows a gap over the slope.
      transform.position.set(item.x, item.y - height * 0.06, item.z);
      transform.rotation.set(0, item.turn, 0);
      // No two copies alike: each a little wider or narrower, lighter or darker.
      const [wide, deep] = copyStretch(item.x, item.z);
      transform.scale.set(height * wide, height, height * deep);
      transform.updateMatrix();
      current.setMatrixAt(index, transform.matrix);
      current.setColorAt(index, copyTint(item.x, item.z, tint));
    });
    current.instanceMatrix.needsUpdate = true;
    if (current.instanceColor) current.instanceColor.needsUpdate = true;
    current.computeBoundingSphere();
  }, [items]);
  return (
    <instancedMesh
      key={items.length}
      name={name}
      ref={mesh}
      args={[geometry, material, items.length]}
      castShadow={shadows}
      receiveShadow
    />
  );
}

/** A swapped kit piece (see MESHY_SWAPS); a campfire also crackles with sparks, a boat rocks on the swell. */
export function SwappedPiece({ item }: { item: { piece: string; x: number; y: number; z: number; turn: number } }) {
  const swap = MESHY_SWAPS[item.piece];
  if (!swap) return null;
  const mesh = <FittedMesh prop={swap.prop} height={swap.height} />;
  return (
    <group position={[item.x, item.y, item.z]} rotation-y={item.turn}>
      {item.piece === "boat-row-small" ? <Rocking phase={item.x}>{mesh}</Rocking> : mesh}
      {item.piece === "campfire_logs" && (
        <Sparkles count={18} scale={[1.2, 2.2, 1.2]} position-y={1.4} size={5} speed={1.6} color="#ffb347" />
      )}
    </group>
  );
}

/** A boat on the swell; only boats run this frame loop, not every swapped piece. */
function Rocking({ phase, children }: { phase: number; children: ReactNode }) {
  const rocking = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!rocking.current) return;
    const time = clock.elapsedTime + phase;
    rocking.current.position.y = Math.sin(time * 1.1) * 0.08;
    rocking.current.rotation.z = Math.sin(time * 0.8) * 0.06;
    rocking.current.rotation.x = Math.sin(time * 0.6 + 1) * 0.04;
  });
  return <group ref={rocking}>{children}</group>;
}

function FittedMesh({ prop, height }: { prop: PropId; height: number }) {
  const model = useFittedProp(prop);
  return <mesh geometry={model.geometry} material={model.material} scale={height} castShadow receiveShadow />;
}

/** The hanging wooden sign (Meshy) by the trail's first tile. */
export function TrailSign({ position }: { position: Vec3 }) {
  return (
    <group position={position} rotation-y={Math.PI / 2}>
      <FittedMesh prop="hangingSign" height={1.4} />
    </group>
  );
}
