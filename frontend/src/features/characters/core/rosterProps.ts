import type { CharacterId } from "..";
import { preloadProps, PROPS, type PropId } from "./props";

/** Props a character's figure wears or keeps mounted from the first frame: the curtain waits for these. */
const WORN_PROPS: Partial<Record<CharacterId, readonly PropId[]>> = {
  archer: ["elvenBow"],
  // Worn on the head of everyone she charms.
  enchantress: ["crimsonRose"],
  fairy: ["frostWand", "fairyWings"],
  kage: ["susanoo", "kunai"],
  seraphiel: ["seraphCrown", "seraphWings"],
  themis: ["justiceSword", "scaleBeam", "scalePan"],
  vinicius: ["viniciusHoe"],
  morwen: ["morwenStaff"],
};

/** Props only an ability or a later event shows: fetched in the background once the match is on screen. */
const RARE_PROPS: Partial<Record<CharacterId, readonly PropId[]>> = {
  archer: ["elvenArrow"],
  auric: ["leviathan"],
  bjorn: ["frostCluster", "frostSpire"],
  necromancer: ["skeletalHand", "undead", "boneColossus"],
  seraphiel: ["fallenCrown", "fallenWings", "hellHand"],
  themis: ["greekColumn"],
  morwen: ["beastWolf", "beastSpider", "beastFrog"],
  warden: ["wardenSpecters"],
  zarek: ["voidWraith"],
  zephyr: ["tenzaiBoulder"],
};

function propsOf(table: typeof WORN_PROPS, characters: readonly CharacterId[]): PropId[] {
  return [...new Set(characters.flatMap((character) => table[character] ?? []))];
}

export function rosterProps(characters: readonly CharacterId[]): PropId[] {
  return [...new Set([...wornProps(characters), ...rareProps(characters)])];
}

export function wornProps(characters: readonly CharacterId[]): PropId[] {
  return propsOf(WORN_PROPS, characters);
}

export function rareProps(characters: readonly CharacterId[]): PropId[] {
  return propsOf(RARE_PROPS, characters);
}

/** The worn props' files, for the scene warmup to wait on (the same cache keys the figures use). */
export function wornPropFiles(characters: readonly CharacterId[]): string[] {
  return wornProps(characters).map((id) => PROPS[id]);
}

/** Starts fetching the props the first frames need. */
export function preloadRosterProps(characters: readonly CharacterId[]): void {
  preloadProps(wornProps(characters));
}

/** The second stage: props that only an ability shows, once the curtain is up (or during a lobby with time to spare). */
export function preloadRareProps(characters: readonly CharacterId[]): void {
  preloadProps(rareProps(characters));
}
