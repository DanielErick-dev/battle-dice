#!/usr/bin/env node
// Shrinks static Meshy models (props) for the web. Usage: docs/assets.md.
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { compactPrimitive, dedup, meshopt, prune, simplify, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { encodeKtx2 } from "./ktx2.mjs";

const OUTPUT_DIR = path.resolve(fileURLToPath(import.meta.url), "../../../public/models/props");
const TEXTURE_SIZE = 512;

// Prop id → source file, vertex budget, texture size (default TEXTURE_SIZE), glow map size `emissive`, `sloppy` (see sloppySimplify)
// and `cropZ` (see cropBehind).
const PROPS = {
  skull: { file: "necromancer/props/skull.glb", vertices: 6_000 },
  skeletalHand: { file: "necromancer/props/hand.glb", vertices: 4_000 },
  skeleton: { file: "necromancer/props/skeleton.glb", vertices: 8_000 },
  // Many at once in an Arrow Rain: kept light.
  elvenArrow: { file: "archer/props/arrow.glb", vertices: 3_000 },
  elvenBow: { file: "archer/props/bow.glb", vertices: 6_000 },
  archerTarget: { file: "archer/props/target.glb", vertices: 8_000 },
  frostWand: { file: "fairy/props/wand.glb", vertices: 6_000 },
  // Zarek's Void roaming the board: a wraith of black smoke (moved in code, not rigged).
  voidWraith: { file: "zarek/props/wraith.glb", vertices: 10_000, texture: 1024 },
  // Themis's scales of justice, hanging from her hand.
  justiceScale: { file: "themis/props/scale.glb", vertices: 8_000, texture: 1024 },
  // Her sword, held point down at her right side.
  justiceSword: { file: "themis/props/sword.glb", vertices: 6_000, texture: 1024 },
  // Ivy-crowned Greek column, one either side of her in her intro.
  greekColumn: { file: "themis/props/column.glb", vertices: 30_000, texture: 1024, sloppy: true },
  // The Silent Verdict's giant scale, in parts so code can tilt the beam and swing the pans.
  scaleBeam: { file: "themis/props/scale-beam.glb", vertices: 8_000, texture: 1024, sloppy: true },
  scalePan: { file: "themis/props/scale-pan.glb", vertices: 8_000, texture: 1024, sloppy: true },
  // Her menu habitat, the tribunal: a stone arena floor, an ivy archway behind her and an offering basin.
  tribunalArena: { file: "themis/props/arena.glb", vertices: 12_000, texture: 2048, sloppy: true },
  tribunalArch: { file: "themis/props/archway.glb", vertices: 14_000, texture: 1024, sloppy: true },
  offeringBasin: { file: "themis/props/basin.glb", vertices: 8_000, texture: 1024, sloppy: true },
  // Akane's menu habitat: a stone courtyard floor ringed with lanterns, and a stone garden lantern.
  akaneCourtyard: { file: "akane/props/courtyard.glb", vertices: 14_000, texture: 2048, sloppy: true },
  akaneLantern: { file: "akane/props/lantern.glb", vertices: 8_000, texture: 1024, sloppy: true },
  // 6.5M vertices of loose blossoms from Meshy (its remesh lost the pink): squeezed hard, the leaves kept apart.
  akaneTree: { file: "akane/props/tree.glb", vertices: 40_000, texture: 2048, sloppy: true },
  viniciusHoe: { file: "vinicius/props/hoe.glb", vertices: 4_000, texture: 1024 },
  // Only 43k vertices after Meshy's remesh: kept whole, as squeezing it smears the texture across its UV seams.
  viniciusGarden: { file: "vinicius/props/garden.glb", vertices: 43_000, texture: 2048 },
  // Her wings, flapped in code (Meshy can't rig a winged figure): see Wings.
  fairyWings: { file: "fairy/props/wings.glb", vertices: 8_000, texture: 1024 },
  seraphWings: { file: "seraphiel/props/wings.glb", vertices: 8_000, texture: 1024 },
  fallenWings: { file: "seraphielFallen/props/wings.glb", vertices: 8_000, texture: 1024 },
  blackFlame: { file: "kage/props/flame.glb", vertices: 9_000 },
  // Chairs sat on after losing turns (see RestChair); error 0.03 halves most with no visible change (checked side by side).
  frostThrone: { file: "fairy/props/chair.glb", vertices: 4_000, error: 0.03 },
  infernalThrone: { file: "akane/props/chair.glb", vertices: 4_000, error: 0.03 },
  wolfThrone: { file: "bjorn/props/chair.glb", vertices: 4_000, error: 0.03 },
  celestialThrone: { file: "seraphiel/props/chair.glb", vertices: 4_000, error: 0.03 },
  ashenThrone: { file: "seraphielFallen/props/chair.glb", vertices: 4_000, error: 0.03 },
  clockworkThrone: { file: "cronos/props/chair.glb", vertices: 4_000, error: 0.03 },
  cyberThrone: { file: "alva/props/chair.glb", vertices: 4_000, error: 0.03 },
  // Unidade Alva's menu habitat, the hangar: machines round the back, a drone hovering over it.
  // Flattened in code to a thin disc under her: the bay's floor.
  hangarPad: { file: "alva/props/landing-pad.glb", vertices: 20_000, texture: 2048, sloppy: true },
  // A braided power cable, flange at one end (-Z, on the floor) and a clamp raised at the other (+Z).
  hangarCable: { file: "alva/props/power-cable.glb", vertices: 12_000, texture: 1024, sloppy: true },
  hangarReactor: { file: "alva/props/alien-reactor.glb", vertices: 12_000, texture: 1024, sloppy: true },
  hangarGenerator: { file: "alva/props/power-generator.glb", vertices: 14_000, texture: 1024, sloppy: true },
  hangarCapsule: { file: "alva/props/crystal-capsule.glb", vertices: 5_500, texture: 1024 },
  hangarRack: { file: "alva/props/server-rack.glb", vertices: 5_300, texture: 1024 },
  hangarCore: { file: "alva/props/hypergate-core.glb", vertices: 4_000, texture: 1024 },
  hangarDrone: { file: "alva/props/sentinel-drone.glb", vertices: 12_000, texture: 1024, sloppy: true },
  obsidianThrone: { file: "kage/props/chair.glb", vertices: 4_000, error: 0.03 },
  elderwoodThrone: { file: "archer/props/chair.glb", vertices: 4_000, error: 0.03 },
  tideThrone: { file: "auric/props/chair.glb", vertices: 4_000, error: 0.03 },
  stormThrone: { file: "monk/props/chair.glb", vertices: 4_000, error: 0.03 },
  crimsonThrone: { file: "witch/props/chair.glb", vertices: 4_000, error: 0.03 },
  jesterThrone: { file: "jester/props/chair.glb", vertices: 4_000, error: 0.03 },
  scribeThrone: { file: "scribe/props/chair.glb", vertices: 4_000, error: 0.03 },
  alchemistThrone: { file: "alchemist/props/chair.glb", vertices: 4_000, error: 0.03 },
  necromancerThrone: { file: "necromancer/props/chair.glb", vertices: 4_000, error: 0.03 },
  elementalThrone: { file: "zephyr/props/chair.glb", vertices: 4_000, error: 0.03 },
  amethystThrone: { file: "zarek/props/chair.glb", vertices: 4_000, error: 0.03 },
  moonThrone: { file: "themis/props/chair.glb", vertices: 4_000, error: 0.03 },
  shadowThrone: { file: "warden/props/chair.glb", vertices: 4_000, error: 0.03 },
  roseThrone: { file: "enchantress/props/chair.glb", vertices: 4_000, error: 0.03 },
  // Crowns worn on the head (see HeadCrown). The fallen one stays ~0.9 MB: its thorns' UV seams stop the simplifier.
  seraphCrown: { file: "seraphiel/props/crown.glb", vertices: 6_000 },
  // Sloppy simplify scrambles its UVs (silver leaves lost), and the plain one stops at its seams: kept as is.
  fallenCrown: { file: "seraphielFallen/props/crown.glb", vertices: 6_000 },
  // Habitat pieces on the menu stages (see features/menu/stage/scenery): stand behind the figure, so kept light.
  // Her menu habitat: a round stone stage under a torii, lanterns and a fence round it.
  kageStage: { file: "kage/props/torii-stage.glb", vertices: 30_000, texture: 2048, error: 0.03 },
  witchCauldron: { file: "witch/props/cauldron.glb", vertices: 8_000 },
  kageTree: { file: "kage/props/tree.glb", vertices: 20_000, texture: 1024, sloppy: true },
  auricCoral: { file: "auric/props/coral.glb", vertices: 10_000, sloppy: true },
  cronosGlobe: { file: "cronos/props/globe.glb", vertices: 8_000 },
  // The island's woods: many copies on the board, so light.
  islandPine: { file: "island/props/pine.glb", vertices: 9_000, texture: 1024 },
  // Far-away stand-ins (LOD), the full model's material: tiny texture, loose error bound so the budget is reached.
  islandPineLow: {
    file: "island/props/pine.glb",
    vertices: 1_200,
    texture: 128,
    sloppy: true,
    sloppyError: 0.3,
    out: "island/pine-low.glb",
  },
  islandRockyTreeLow: {
    file: "island/props/rockyTree.glb",
    vertices: 1_800,
    texture: 128,
    sloppy: true,
    sloppyError: 0.3,
    out: "island/rockyTree-low.glb",
  },
  islandRockLow: {
    file: "island/props/rock.glb",
    vertices: 700,
    texture: 128,
    sloppy: true,
    sloppyError: 0.3,
    out: "island/rock-low.glb",
  },
  islandShrubLow: {
    file: "island/props/shrub.glb",
    vertices: 900,
    texture: 128,
    sloppy: true,
    sloppyError: 0.3,
    out: "island/shrub-low.glb",
  },
  islandDeadTreeLow: {
    file: "island/props/dead-tree.glb",
    vertices: 1_400,
    texture: 128,
    sloppy: true,
    sloppyError: 0.3,
    out: "island/dead-tree-low.glb",
  },
  islandMossyRocksLow: {
    file: "island/props/mossy-rocks.glb",
    vertices: 900,
    texture: 128,
    sloppy: true,
    sloppyError: 0.3,
    out: "island/mossy-rocks-low.glb",
  },
  islandRockyTree: { file: "island/props/rockyTree.glb", vertices: 12_000, sloppy: true },
  bjornCrystal: { file: "bjorn/props/crystal.glb", vertices: 6_000 },
  roseCandelabra: { file: "enchantress/props/candelabra.glb", vertices: 9_000, sloppy: true },
  // Kage Rubra's Susanoo towers over the tile: more detail than the small props.
  susanoo: { file: "kage/props/susanoo.glb", vertices: 16_000, texture: 1024 },
  // The island's path furniture: lamp posts along the trail, benches and a wooden bridge.
  lanternPost: { file: "island/props/lantern-post.glb", vertices: 2_200, texture: 512 },
  islandBench: { file: "island/props/bench.glb", vertices: 6_000, texture: 1024, sloppy: true },
  woodenBridge: { file: "island/props/bridge.glb", vertices: 12_000, texture: 1024, sloppy: true },
  // Floats over every lost-turn tile.
  hourglass: { file: "board/props/hourglass.glb", vertices: 5_000, texture: 1024 },
  // The Crystal Fairy's snow heaped on a tile.
  snowPile: { file: "fairy/props/snow.glb", vertices: 5_000, texture: 1024 },
  // The Shadow Warden's three apparitions, one model (moved in code).
  wardenSpecters: { file: "warden/props/specters.glb", vertices: 18_000, texture: 1024, sloppy: true },
  // More island furniture: a stone windmill, a bamboo boat by the shore, a hanging sign and campfires by the tents.
  islandWindmill: { file: "island/props/windmill.glb", vertices: 4_100, texture: 1024 },
  bambooBoat: { file: "island/props/boat.glb", vertices: 4_000, texture: 1024 },
  // The countryside's boulders and bushes, many copies each.
  islandRock: { file: "island/props/rock.glb", vertices: 1_800, texture: 1024, sloppy: true },
  islandShrub: { file: "island/props/shrub.glb", vertices: 6_000, texture: 1024, sloppy: true },
  // Woodland variety: a dead tree, a mossy log, glowing mushrooms and a mossy rock cluster, many copies each.
  islandDeadTree: { file: "island/props/dead-tree.glb", vertices: 8_000, texture: 1024, sloppy: true },
  islandDriftwood: { file: "island/props/driftwood.glb", vertices: 3_000, texture: 1024, sloppy: true },
  islandGlowcaps: { file: "island/props/glowcaps.glb", vertices: 4_000, texture: 1024, sloppy: true },
  islandMossyRocks: { file: "island/props/mossy-rocks.glb", vertices: 4_000, texture: 1024, sloppy: true },
  // Our own houses (only a handful, in the village: detailed) and the island's spike trap (one per trap tile).
  spikeTrap: { file: "board/props/spike-trap.glb", vertices: 8_000, texture: 1024, sloppy: true },
  // Rigged fauna, animated in code by their bones (see Fauna.tsx); sloppy only drops triangles, so the skin weights hold.
  islandBat: { file: "island/props/bat.glb", vertices: 4_000, texture: 512 },
  islandCrow: { file: "island/props/midnight-sentinel.glb", vertices: 20_000, texture: 1024, sloppy: true },
  // The same crow with its wings spread and rigged: swapped in when a perched one takes off.
  islandCrowFlight: { file: "island/props/crow-flight.glb", vertices: 12_000, texture: 1024, sloppy: true },
  // Variety among the bushes: two dark glowing flowers (many copies).
  shadowFlower: { file: "island/props/shadow-flower.glb", vertices: 3_000, texture: 512, sloppy: true },
  nebulaBloom: { file: "island/props/nebula-bloom.glb", vertices: 3_000, texture: 512, sloppy: true },
  // Auric's Leviathan, rigged (a 12-bone tail swayed in code): it also replaces the old sea dragon off the shore.
  leviathan: { file: "island/props/tidewyrm.glb", vertices: 20_000, texture: 1024, sloppy: true },
  hangingSign: { file: "island/props/sign.glb", vertices: 6_000, texture: 1024, sloppy: true },
  campfire: { file: "island/props/campfire.glb", vertices: 9_000, texture: 1024, sloppy: true },
  // Card tiles: the lid is split off in code so it can open (see CardChest).
  cardChest: { file: "board/props/chest.glb", vertices: 9_000, texture: 1024, sloppy: true },
  // The trail's slab, warped onto every tile of the road (about 200 of them), so kept light; only its front
  // part (walkway, kerbs, grass): its back holds two bushes that would hide the figures.
  pathSlab: { file: "board/props/path-slab.glb", vertices: 2_200, texture: 1024, sloppy: true, cropZ: 0.45 },
  // Tenzai's fire and earth: his orbit charms, the flame in his hand and the stones of his wall.
  tenzaiFlame: { file: "zephyr/props/flame.glb", vertices: 3_000, texture: 512 },
  tenzaiBoulder: { file: "zephyr/props/boulder.glb", vertices: 2_500, texture: 512 },
  // The counter beside the Alchemist in her habitat.
  // Her menu habitat: an emerald ritual circle as the floor, an alchemist's sanctuary behind her, a cauldron.
  alchemyCircle: {
    file: "alchemist/props/ritual-circle.glb",
    vertices: 24_000,
    texture: 2048,
    emissive: 512,
    sloppy: true,
  },
  alchemySanctuary: { file: "alchemist/props/sanctuary.glb", vertices: 14_000, texture: 1024, sloppy: true },
  // The Shadow Warden's menu habitat: a graveyard portal behind him in the mist.
  // Seraphiel's menu habitat: the Celestial Oracle sanctuary behind his dais.
  oracleSanctuary: { file: "seraphiel/props/oracle-sanctuary.glb", vertices: 40_000, texture: 2048 },
  // Bjorn's and the Flesh Scribe's menu habitats (shown one at a time, so kept whole with a sharp texture).
  cronosObservatory: { file: "cronos/props/observatory.glb", vertices: 40_000, texture: 2048 },
  fairyHollow: { file: "fairy/props/crystal-hollow.glb", vertices: 40_000, texture: 2048 },
  monkShrine: { file: "monk/props/tempest-shrine.glb", vertices: 40_000, texture: 2048 },
  auricTemple: { file: "auric/props/sunken-temple.glb", vertices: 40_000, texture: 2048 },
  frozenAltar: { file: "bjorn/props/frozen-altar.glb", vertices: 40_000, texture: 2048 },
  // Crystals bursting from the altar floor where his fist lands in the intro, and staying there.
  frostCluster: { file: "bjorn/props/crystal-cluster.glb", vertices: 6_000, texture: 1024 },
  frostSpire: { file: "bjorn/props/frostspire.glb", vertices: 2_000, texture: 1024 },
  // Zarek's menu habitat, kept whole: UV seams lock the simplifier (see VoidCitadel).
  voidCitadel: { file: "zarek/props/citadel.glb", vertices: 40_000, texture: 2048, emissive: 512 },
  // Tenzai's menu habitat: a round crucible of the four elements, its floating crystals bobbed in code.
  elementalCrucible: { file: "zephyr/props/crucible.glb", vertices: 13_000, texture: 2048 },
  arcaneAltar: { file: "scribe/props/arcane-altar.glb", vertices: 40_000, texture: 2048 },
  graveyardPortal: { file: "warden/props/graveyard-portal.glb", vertices: 40_000, texture: 2048 },
  alchemyCauldron: { file: "alchemist/props/cauldron.glb", vertices: 14_000, texture: 1024, sloppy: true },
  alchemyCounter: { file: "alchemist/props/counter.glb", vertices: 9_000, texture: 1024, sloppy: true },
  witchStaff: { file: "witch/props/staff.glb", vertices: 5_000, texture: 1024 },
  gravestone: { file: "necromancer/props/gravestone.glb", vertices: 6_000, texture: 1024, sloppy: true },
};

const { values } = parseArgs({ options: { source: { type: "string" }, only: { type: "string" } } });
if (!values.source) {
  console.error("Usage: build-props.mjs --source <folder with one subfolder per character> [--only <id>]");
  process.exit(1);
}

await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
await mkdir(OUTPUT_DIR, { recursive: true });

for (const [
  id,
  { file, vertices, texture = TEXTURE_SIZE, emissive, sloppy = false, sloppyError, cropZ, error = 0.01, out },
] of Object.entries(PROPS)) {
  if (values.only && values.only !== id) continue;
  const document = await io.read(path.join(values.source, file));
  const root = document.getRoot();
  // Only the colour is worth its bytes at this size; normal and roughness maps go.
  for (const material of root.listMaterials()) {
    material.setNormalTexture(null).setMetallicRoughnessTexture(null).setMetallicFactor(0).setRoughnessFactor(0.8);
  }
  if (cropZ !== undefined) await document.transform(cropBehind(cropZ));
  dropSkins(document);
  const count = root.listMeshes()[0].listPrimitives()[0].getAttribute("POSITION").getCount();
  await document.transform(
    dedup(),
    weld(),
    sloppy
      ? sloppySimplify(Math.min(1, vertices / count), sloppyError)
      : simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, vertices / count), error }),
    repairNormals(),
    // A nearly black glow map needs no more than a few specks' worth of pixels.
    ...(emissive
      ? [textureCompress({ encoder: sharp, targetFormat: "webp", resize: [emissive, emissive], slots: /emissive/ })]
      : []),
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [texture, texture] }),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
  // Same layout as the source: one folder per character (props/<codeId>/<name>.glb).
  const output = path.join(OUTPUT_DIR, out ?? file.replace("/props/", "/"));
  await mkdir(path.dirname(output), { recursive: true });
  await encodeKtx2(document, output);
  await io.write(output, document);
  const { size } = await stat(output);
  console.log(`${id}: ${(size / 1024).toFixed(0)} KB → ${path.relative(process.cwd(), output)}`);
}

/** Meshy's auto-rig on a scenery piece is of no use to a static prop: its bones and weights go. */
function dropSkins(document) {
  const root = document.getRoot();
  for (const node of root.listNodes()) node.setSkin(null);
  for (const skin of root.listSkins()) skin.dispose();
  for (const mesh of root.listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      for (const semantic of primitive.listSemantics()) {
        if (semantic.startsWith("JOINTS_") || semantic.startsWith("WEIGHTS_")) primitive.setAttribute(semantic, null);
      }
    }
  }
}

/** Drops the triangles in the back `share` of the model's depth (lowest z), by their centres. */
function cropBehind(share) {
  return (document) => {
    for (const mesh of document.getRoot().listMeshes()) {
      for (const primitive of mesh.listPrimitives()) {
        const positions = primitive.getAttribute("POSITION");
        const indices = primitive.getIndices();
        const [min, max] = [positions.getMin([]), positions.getMax([])];
        const cut = min[2] + (max[2] - min[2]) * share;
        const point = [0, 0, 0];
        const kept = [];
        const all = indices.getArray();
        for (let index = 0; index < all.length; index += 3) {
          let z = 0;
          for (let corner = 0; corner < 3; corner++) z += positions.getElement(all[index + corner], point)[2] / 3;
          if (z >= cut) kept.push(all[index], all[index + 1], all[index + 2]);
        }
        indices.setArray(new Uint32Array(kept));
        compactPrimitive(primitive);
      }
    }
  };
}

/**
 * Zero-length normals (collapsed triangles) become NaN in the shader, and the bloom smears
 * one NaN pixel over the whole screen: they point straight up instead.
 */
function repairNormals() {
  return (document) => {
    for (const mesh of document.getRoot().listMeshes()) {
      for (const primitive of mesh.listPrimitives()) {
        const normals = primitive.getAttribute("NORMAL");
        if (!normals) continue;
        const normal = [0, 0, 0];
        for (let index = 0; index < normals.getCount(); index++) {
          normals.getElement(index, normal);
          const length = Math.hypot(...normal);
          if (Number.isFinite(length) && length > 1e-6) continue;
          normals.setElement(index, [0, 1, 0]);
        }
      }
    }
  };
}

/**
 * Simplifies ignoring UV seams and topology: foliage is thousands of loose leaves, each its own UV island,
 * which the regular simplifier won't merge (a tree stayed at 1.1M vertices).
 */
function sloppySimplify(ratio, maxError = 0.05) {
  return (document) => {
    for (const mesh of document.getRoot().listMeshes()) {
      for (const primitive of mesh.listPrimitives()) {
        const indices = primitive.getIndices();
        const positions = new Float32Array(primitive.getAttribute("POSITION").getArray());
        const target = Math.floor((indices.getCount() * ratio) / 3) * 3;
        const [kept] = MeshoptSimplifier.simplifySloppy(
          new Uint32Array(indices.getArray()),
          positions,
          3,
          null,
          target,
          maxError,
        );
        indices.setArray(kept);
        compactPrimitive(primitive);
      }
    }
  };
}
