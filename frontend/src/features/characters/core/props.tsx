"use client";

import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import type { BufferGeometry, Mesh, MeshStandardMaterial, Object3D } from "three";
import { floatCopy } from "./floatCopy";
import { disposeFields, useSharedDerived } from "./sharedDerived";
import { enableKtx2 } from "@/features/shared/three/ktx2";

/** Static models built from Meshy exports by scripts/props/build-props.mjs (list in scripts/props/manifest.mjs). */
export const PROPS = {
  skull: "/models/props/necromancer/skull.glb",
  skeletalHand: "/models/props/necromancer/hand.glb",
  skeleton: "/models/props/necromancer/skeleton.glb",
  elvenArrow: "/models/props/archer/arrow.glb",
  elvenBow: "/models/props/archer/bow.glb",
  archerTarget: "/models/props/archer/target.glb",
  islandPine: "/models/props/island/pine.glb",
  islandPineLow: "/models/props/island/pine-low.glb",
  islandRockyTreeLow: "/models/props/island/rockyTree-low.glb",
  islandRockLow: "/models/props/island/rock-low.glb",
  islandShrubLow: "/models/props/island/shrub-low.glb",
  shadowFlowerLow: "/models/props/island/shadow-flower-low.glb",
  nebulaBloomLow: "/models/props/island/nebula-bloom-low.glb",
  islandDeadTreeLow: "/models/props/island/dead-tree-low.glb",
  islandMossyRocksLow: "/models/props/island/mossy-rocks-low.glb",
  islandRockyTree: "/models/props/island/rockyTree.glb",
  frostWand: "/models/props/fairy/wand.glb",
  justiceScale: "/models/props/themis/scale.glb",
  justiceSword: "/models/props/themis/sword.glb",
  greekColumn: "/models/props/themis/column.glb",
  scaleBeam: "/models/props/themis/scale-beam.glb",
  scalePan: "/models/props/themis/scale-pan.glb",
  tribunalArena: "/models/props/themis/arena.glb",
  tribunalArch: "/models/props/themis/archway.glb",
  offeringBasin: "/models/props/themis/basin.glb",
  akaneCourtyard: "/models/props/akane/courtyard.glb",
  akaneLantern: "/models/props/akane/lantern.glb",
  akaneTree: "/models/props/akane/tree.glb",
  viniciusHoe: "/models/props/vinicius/hoe.glb",
  viniciusGarden: "/models/props/vinicius/garden.glb",
  voidWraith: "/models/props/zarek/wraith-rigged.glb",
  beastWolf: "/models/props/morwen/wolf.glb",
  beastSpider: "/models/props/morwen/spider.glb",
  beastFrog: "/models/props/morwen/frog.glb",
  hellHand: "/models/props/seraphiel/hell-hand.glb",
  fairyWings: "/models/props/fairy/wings.glb",
  seraphWings: "/models/props/seraphiel/wings.glb",
  fallenWings: "/models/props/seraphielFallen/wings.glb",
  blackFlame: "/models/props/kage/flame.glb",
  frostThrone: "/models/props/fairy/chair.glb",
  infernalThrone: "/models/props/akane/chair.glb",
  wolfThrone: "/models/props/bjorn/chair.glb",
  celestialThrone: "/models/props/seraphiel/chair.glb",
  ashenThrone: "/models/props/seraphielFallen/chair.glb",
  clockworkThrone: "/models/props/cronos/chair.glb",
  cyberThrone: "/models/props/alva/chair.glb",
  hangarPad: "/models/props/alva/landing-pad.glb",
  hangarCable: "/models/props/alva/power-cable.glb",
  hangarReactor: "/models/props/alva/alien-reactor.glb",
  hangarGenerator: "/models/props/alva/power-generator.glb",
  hangarCapsule: "/models/props/alva/crystal-capsule.glb",
  hangarRack: "/models/props/alva/server-rack.glb",
  hangarCore: "/models/props/alva/hypergate-core.glb",
  hangarDrone: "/models/props/alva/sentinel-drone.glb",
  obsidianThrone: "/models/props/kage/chair.glb",
  elderwoodThrone: "/models/props/archer/chair.glb",
  tideThrone: "/models/props/auric/chair.glb",
  stormThrone: "/models/props/monk/chair.glb",
  crimsonThrone: "/models/props/morwen/chair.glb",
  jesterThrone: "/models/props/jester/chair.glb",
  scribeThrone: "/models/props/scribe/chair.glb",
  alchemistThrone: "/models/props/alchemist/chair.glb",
  necromancerThrone: "/models/props/necromancer/chair.glb",
  elementalThrone: "/models/props/zephyr/chair.glb",
  amethystThrone: "/models/props/zarek/chair.glb",
  moonThrone: "/models/props/themis/chair.glb",
  shadowThrone: "/models/props/warden/chair.glb",
  roseThrone: "/models/props/enchantress/chair.glb",
  seraphCrown: "/models/props/seraphiel/crown.glb",
  fallenCrown: "/models/props/seraphielFallen/crown.glb",
  kageStage: "/models/props/kage/torii-stage.glb",
  kageStageLow: "/models/props/kage/torii-stage-low.glb",
  morwenCauldron: "/models/props/morwen/cauldron.glb",
  kageTree: "/models/props/kage/tree.glb",
  auricCoral: "/models/props/auric/coral.glb",
  cronosGlobe: "/models/props/cronos/globe.glb",
  bjornCrystal: "/models/props/bjorn/crystal.glb",
  roseCandelabra: "/models/props/enchantress/candelabra.glb",
  crimsonRose: "/models/props/enchantress/rose-lite.glb",
  crimsonSanctuary: "/models/props/enchantress/sanctuary.glb",
  enchantressHandbag: "/models/props/enchantress/handbag.glb",
  susanoo: "/models/props/kage/susanoo.glb",
  lanternPost: "/models/props/island/lantern-post.glb",
  islandBench: "/models/props/island/bench.glb",
  woodenBridge: "/models/props/island/bridge.glb",
  hourglass: "/models/props/board/hourglass.glb",
  wardenSpecters: "/models/props/warden/specters.glb",
  islandWindmill: "/models/props/island/windmill.glb",
  bambooBoat: "/models/props/island/boat.glb",
  hangingSign: "/models/props/island/sign.glb",
  campfire: "/models/props/island/campfire.glb",
  cardChest: "/models/props/board/chest.glb",
  pathSlab: "/models/props/board/path-slab.glb",
  islandRock: "/models/props/island/rock.glb",
  islandDeadTree: "/models/props/island/dead-tree.glb",
  islandDriftwood: "/models/props/island/driftwood.glb",
  islandGlowcaps: "/models/props/island/glowcaps.glb",
  islandMossyRocks: "/models/props/island/mossy-rocks.glb",
  spikeTrap: "/models/props/board/spike-trap.glb",
  islandBat: "/models/props/island/bat.glb",
  islandCrow: "/models/props/island/midnight-sentinel.glb",
  islandCrowFlight: "/models/props/island/crow-flight.glb",
  islandShrub: "/models/props/island/shrub.glb",
  shadowFlower: "/models/props/island/shadow-flower.glb",
  nebulaBloom: "/models/props/island/nebula-bloom.glb",
  leviathan: "/models/props/island/tidewyrm.glb",
  tenzaiFlame: "/models/props/zephyr/flame.glb",
  tenzaiBoulder: "/models/props/zephyr/boulder.glb",
  alchemyCounter: "/models/props/alchemist/counter.glb",
  alchemyCircle: "/models/props/alchemist/ritual-circle.glb",
  alchemySanctuary: "/models/props/alchemist/sanctuary.glb",
  graveyardPortal: "/models/props/warden/graveyard-portal.glb",
  frozenAltar: "/models/props/bjorn/frozen-altar.glb",
  frostCluster: "/models/props/bjorn/crystal-cluster.glb",
  frostSpire: "/models/props/bjorn/frostspire.glb",
  voidCitadel: "/models/props/zarek/citadel.glb",
  elementalCrucible: "/models/props/zephyr/crucible.glb",
  auricTemple: "/models/props/auric/sunken-temple.glb",
  monkShrine: "/models/props/monk/tempest-shrine.glb",
  cronosObservatory: "/models/props/cronos/observatory.glb",
  fairyHollow: "/models/props/fairy/crystal-hollow.glb",
  arcaneAltar: "/models/props/scribe/arcane-altar.glb",
  oracleSanctuary: "/models/props/seraphiel/oracle-sanctuary.glb",
  alchemyCauldron: "/models/props/alchemist/cauldron.glb",
  morwenStaff: "/models/props/morwen/staff.glb",
  gravestone: "/models/props/necromancer/gravestone.glb",
} as const;
export type PropId = keyof typeof PROPS;

/** Meshy exports every prop at this height, centred on the origin and facing +Z. */
export const PROP_HEIGHT = 1.9;

export function preloadProps(ids: PropId[]): void {
  enableKtx2();
  for (const id of ids) useGLTF.preload(PROPS[id]);
}

/** The single mesh of a prop: its geometry and material, shared by every copy. */
export function usePropMesh(id: PropId): { geometry: BufferGeometry; material: MeshStandardMaterial } {
  const { scene } = useGLTF(PROPS[id]);
  return useMemo(() => firstMesh(scene, id), [scene, id]);
}

function firstMesh(scene: Object3D, id: PropId): { geometry: BufferGeometry; material: MeshStandardMaterial } {
  let found: Mesh | undefined;
  scene.traverse((node) => {
    if (!found && (node as Mesh).isMesh) found = node as Mesh;
  });
  if (!found) throw new Error(`No mesh in prop ${id}`);
  return { geometry: found.geometry, material: found.material as MeshStandardMaterial };
}

/** Normalized to height 1 on its base, whatever size Meshy exported it at; `size` is in those units. */
export function useFittedProp(id: PropId): {
  geometry: BufferGeometry;
  material: MeshStandardMaterial;
  size: [number, number, number];
} {
  const { geometry, material } = usePropMesh(id);
  // One fitted copy per model, shared by every tile and scattered copy using it, freed with the last of them.
  const fitted = useSharedDerived("fitted", geometry, fittedCopy, disposeFields);
  // Stable between renders: callers key their bent and merged geometry on it (see PathSlabs).
  return useMemo(() => ({ ...fitted, material }), [fitted, material]);
}

function fittedCopy(geometry: BufferGeometry) {
  const copy = floatCopy(geometry);
  copy.computeBoundingBox();
  const box = copy.boundingBox!;
  const height = box.max.y - box.min.y || 1;
  // Read before the transforms below: three recomputes `box` in place as they apply.
  const size: [number, number, number] = [(box.max.x - box.min.x) / height, 1, (box.max.z - box.min.z) / height];
  copy
    .translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2)
    .scale(1 / height, 1 / height, 1 / height);
  return { geometry: copy, size };
}

/** A copy of a prop's material that can fade out, its colour darkened by `shade` (1 keeps it). */
export function fadingMaterial(material: MeshStandardMaterial, shade = 1): MeshStandardMaterial {
  const copy = material.clone();
  copy.transparent = true;
  copy.color.multiplyScalar(shade);
  return copy;
}

/** A prop `height` tall, centred on its origin, or `standing` on it. */
export function Prop({
  geometry,
  material,
  height,
  standing = false,
}: {
  geometry: BufferGeometry;
  material: MeshStandardMaterial;
  height: number;
  standing?: boolean;
}) {
  return (
    <mesh geometry={geometry} material={material} scale={height / PROP_HEIGHT} position-y={standing ? height / 2 : 0} />
  );
}

/** Where a prop's point sits, given in its export's units (see PROP_HEIGHT), for a copy `height` tall. */
export function propPoint(height: number, [x, y, z]: [number, number, number]): [number, number, number] {
  const unit = height / PROP_HEIGHT;
  return [x * unit, y * unit, z * unit];
}
