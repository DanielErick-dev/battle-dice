// Props built from the Meshy exports: one entry per GLB the game loads. Usage: docs/assets.md.

/** Texture size when an entry gives none. */
export const TEXTURE_SIZE = 512;

// Prop id → source file, vertex budget, texture size (default TEXTURE_SIZE), glow map size `emissive`, `sloppy` (see sloppySimplify)
// `cropZ` (see cropBehind) and `skinned` (keeps the rig, for a prop whose bones are moved in code).
export const PROPS = {
  skull: { file: "necromancer/props/skull.glb", vertices: 6_000 },
  skeletalHand: { file: "necromancer/props/hand.glb", vertices: 4_000 },
  skeleton: { file: "necromancer/props/skeleton.glb", vertices: 8_000 },
  // Many at once in an Arrow Rain: kept light.
  elvenArrow: { file: "archer/props/arrow.glb", vertices: 3_000 },
  elvenBow: { file: "archer/props/bow.glb", vertices: 6_000 },
  archerTarget: { file: "archer/props/target.glb", vertices: 8_000 },
  frostWand: { file: "fairy/props/wand.glb", vertices: 6_000 },
  // Zarek's Void roaming the board: a wraith of black smoke (moved in code, not rigged).
  // The Void's Voidwraith Ascendant, rigged by Meshy with no clip: its bones are moved in code (see VoidWraith).
  voidWraith: { file: "zarek/props/wraith-rigged.glb", vertices: 12_000, texture: 1024, skinned: true },
  // The hand of Hell's Drag, sculpted and rigged in Blender (scripts/blender/hell-hand.py).
  hellHand: { file: "seraphiel/props/hell-hand.glb", vertices: 8_000, skinned: true },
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
  crimsonThrone: { file: "morwen/props/chair.glb", vertices: 4_000, error: 0.03 },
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
  // The same stage as her landmark on the island: seen from the board camera, so a fraction of the detail.
  kageStageLow: {
    file: "kage/props/torii-stage.glb",
    vertices: 5_000,
    texture: 512,
    error: 0.08,
    out: "kage/torii-stage-low.glb",
  },
  morwenCauldron: { file: "morwen/props/cauldron.glb", vertices: 8_000 },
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
  islandShrubLow: { file: "island/props/shrub-low.glb", vertices: 3_000, texture: 256, out: "island/shrub-low.glb" },
  shadowFlowerLow: {
    file: "island/props/shadow-flower-low.glb",
    vertices: 3_000,
    texture: 128,
    out: "island/shadow-flower-low.glb",
  },
  nebulaBloomLow: {
    file: "island/props/nebula-bloom-low.glb",
    vertices: 3_000,
    texture: 128,
    out: "island/nebula-bloom-low.glb",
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
  // Cut to 16k faces in Blender first (rose-lite.glb, see docs/assets.md): meshopt can't collapse its UV seams.
  crimsonRose: { file: "enchantress/props/rose-lite.glb", vertices: 9_000, texture: 1024 },
  // Her menu habitat, a crimson astral sanctuary: 56k vertices after Meshy's remesh, kept nearly whole.
  crimsonSanctuary: { file: "enchantress/props/sanctuary.glb", vertices: 40_000, texture: 2048 },
  // Her handbag on the crook of her right arm through the intro walk (see Handbag).
  enchantressHandbag: { file: "enchantress/props/handbag.glb", vertices: 6_000, texture: 1024 },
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
  // Cut in Blender (-lite): sloppy ignores UV seams and smeared the leaves' texture into shreds.
  islandShrub: { file: "island/props/shrub-lite.glb", vertices: 9_000, texture: 1024, out: "island/shrub.glb" },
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
  // Cut in Blender first (-lite, scripts/blender/decimate.py), which keeps their UV seams.
  shadowFlower: {
    file: "island/props/shadow-flower-lite.glb",
    vertices: 5_000,
    texture: 512,
    out: "island/shadow-flower.glb",
  },
  nebulaBloom: {
    file: "island/props/nebula-bloom-lite.glb",
    vertices: 5_000,
    texture: 512,
    out: "island/nebula-bloom.glb",
  },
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
  morwenStaff: { file: "morwen/props/staff.glb", vertices: 5_000, texture: 1024 },
  // Morwen's beasts, sculpted and animated by scripts/blender/beasts.
  beastWolf: { file: "morwen/props/wolf.glb", animated: true },
  beastSpider: { file: "morwen/props/spider.glb", animated: true },
  beastFrog: { file: "morwen/props/frog.glb", animated: true },
  gravestone: { file: "necromancer/props/gravestone.glb", vertices: 6_000, texture: 1024, sloppy: true },
};
