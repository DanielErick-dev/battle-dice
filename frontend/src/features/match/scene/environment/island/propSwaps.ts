import type { PropId } from "@/features/characters/core/props";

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
