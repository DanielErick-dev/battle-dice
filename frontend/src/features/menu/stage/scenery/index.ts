import { lazy, type ComponentType } from "react";
import type { SceneryId } from "@/features/characters/types";
import type { MoteId } from "../moteLooks";
import type { SceneryProps } from "./types";

// Each habitat (with the models it preloads) downloads only when its character is on stage.
function habitat(load: () => Promise<ComponentType<SceneryProps>>) {
  return lazy(() => load().then((component) => ({ default: component })));
}

const AlchemyLab = habitat(() => import("./alchemyLab/AlchemyLab").then((module) => module.AlchemyLab));
const CrimsonSanctuary = habitat(() =>
  import("./crimsonSanctuary/CrimsonSanctuary").then((module) => module.CrimsonSanctuary),
);
const BurningShrine = habitat(() => import("./burningShrine/BurningShrine").then((module) => module.BurningShrine));
const CardTable = habitat(() => import("./cardTable/CardTable").then((module) => module.CardTable));
const CrystalGrove = habitat(() => import("./crystalGrove/CrystalGrove").then((module) => module.CrystalGrove));
const ElvenGlade = habitat(() => import("./elvenGlade/ElvenGlade").then((module) => module.ElvenGlade));
const FarmPlot = habitat(() => import("./farmPlot/FarmPlot").then((module) => module.FarmPlot));
const FrozenWastes = habitat(() => import("./frozenWastes/FrozenWastes").then((module) => module.FrozenWastes));
const GearWorks = habitat(() => import("./gearWorks/GearWorks").then((module) => module.GearWorks));
const Graveyard = habitat(() => import("./graveyard/Graveyard").then((module) => module.Graveyard));
const HangarBay = habitat(() => import("./hangarBay/HangarBay").then((module) => module.HangarBay));
const MistRuins = habitat(() => import("./mistRuins/MistRuins").then((module) => module.MistRuins));
const SakuraCourtyard = habitat(() =>
  import("./sakuraCourtyard/SakuraCourtyard").then((module) => module.SakuraCourtyard),
);
const Sanctuary = habitat(() => import("./sanctuary/Sanctuary").then((module) => module.Sanctuary));
const ScorchedSanctuary = habitat(() => import("./sanctuary/Sanctuary").then((module) => module.ScorchedSanctuary));
const Scriptorium = habitat(() => import("./scriptorium/Scriptorium").then((module) => module.Scriptorium));
const StormTemple = habitat(() => import("./stormTemple/StormTemple").then((module) => module.StormTemple));
const Tribunal = habitat(() => import("./tribunal/Tribunal").then((module) => module.Tribunal));
const SunkenTemple = habitat(() => import("./sunkenTemple/SunkenTemple").then((module) => module.SunkenTemple));
const VoidCitadel = habitat(() => import("./voidRift/VoidCitadel").then((module) => module.VoidCitadel));
const ElementalCrucible = habitat(() =>
  import("./windPeak/ElementalCrucible").then((module) => module.ElementalCrucible),
);
const MorwenHollow = habitat(() => import("./morwenHollow/MorwenHollow").then((module) => module.MorwenHollow));

/** A character's own ground on the menu stage, in place of the rune pedestal (origin on the floor). */
export interface Scenery {
  component: ComponentType<SceneryProps>;
  /** Tints the stage's coloured lights instead of the character's accent. */
  light?: string;
  /** A darker stage: dimmer lights, a black glow under the canvas and no bright rising motes. */
  dim?: boolean;
  /** Brings its own weather (snow, ash…), so the rising motes stay off. */
  weather?: boolean;
  /** What drifts through the air, on a stage neither dim nor with weather (embers by default). */
  motes?: MoteId;
}

export const SCENERY = {
  // A graveyard is lit by a cold, sickly glimmer rather than the character's bright accent.
  graveyard: { component: Graveyard, light: "#6f8a6c", dim: true },
  scriptorium: { component: Scriptorium, motes: "runes" },
  tundra: { component: FrozenWastes, weather: true },
  sanctuary: { component: Sanctuary, motes: "feathers" },
  // The same altar burnt black: the light is the lava's, not the sky's.
  scorchedSanctuary: { component: ScorchedSanctuary, light: "#ff4a1c", motes: "embers" },
  voidRift: { component: VoidCitadel, dim: true },
  mistRuins: { component: MistRuins, light: "#5a6e9a", dim: true },
  burningShrine: { component: BurningShrine, weather: true },
  // Its own falling petals take the place of the rising motes.
  crimsonSanctuary: { component: CrimsonSanctuary, weather: true },
  // Lit gold like her sacred fire, not the character's blue; no blue motes drifting over the stone either.
  tribunal: { component: Tribunal, light: "#ffcf7a", weather: true },
  // Under the sea the gold is lit by a teal wash; the bubbles stand in for the motes.
  sunkenTemple: { component: SunkenTemple, light: "#3cc6c0", weather: true },
  gearworks: { component: GearWorks, motes: "gearSparks" },
  hangar: { component: HangarBay, light: "#8ecbff", motes: "static" },
  glade: { component: ElvenGlade, weather: true },
  grove: { component: CrystalGrove, weather: true },
  peak: { component: ElementalCrucible, weather: true },
  temple: { component: StormTemple, motes: "static" },
  morwenHollow: { component: MorwenHollow, motes: "embers" },
  alchemyLab: { component: AlchemyLab, motes: "bubbles" },
  cardTable: { component: CardTable, motes: "suits" },
  // Its own falling petals take the place of the rising motes.
  sakuraCourtyard: { component: SakuraCourtyard, weather: true },
  // Warm afternoon sun over the soil.
  farmPlot: { component: FarmPlot, light: "#ffd58a", motes: "seeds" },
} as const satisfies Record<SceneryId, Scenery>;
