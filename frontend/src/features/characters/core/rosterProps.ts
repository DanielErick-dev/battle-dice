import type { CharacterId } from "..";
import { preloadProps, type PropId } from "./props";

/** Props only a character's own kit shows, wings included; black fire (also the Void's) loads for every match. */
const CHARACTER_PROPS: Partial<Record<CharacterId, readonly PropId[]>> = {
  archer: ["elvenBow", "elvenArrow"],
  bjorn: ["frostCluster", "frostSpire"],
  fairy: ["frostWand", "fairyWings"],
  kage: ["susanoo"],
  necromancer: ["skull", "skeletalHand", "skeleton"],
  seraphiel: ["seraphCrown", "fallenCrown", "seraphWings", "fallenWings"],
  themis: ["greekColumn", "scaleBeam", "scalePan", "justiceSword"],
  vinicius: ["viniciusHoe"],
  witch: ["witchStaff"],
  zarek: ["voidWraith"],
  zephyr: ["tenzaiFlame", "tenzaiBoulder"],
};

export function rosterProps(characters: readonly CharacterId[]): PropId[] {
  return [...new Set(characters.flatMap((character) => CHARACTER_PROPS[character] ?? []))];
}

/** Starts fetching the roster's own props, so none of them suspends the scene the first time it appears. */
export function preloadRosterProps(characters: readonly CharacterId[]): void {
  preloadProps(rosterProps(characters));
}
