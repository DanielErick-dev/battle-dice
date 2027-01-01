"use client";

import { Color } from "three";
import type { BeastKind } from "@/game/domain/characters/morwen/types";
import { useCreatureRig, type CreatureRig } from "../core/creatureRig";
import type { PropId } from "../core/props";

const MODELS: Record<BeastKind, PropId> = { wolf: "beastWolf", spider: "beastSpider", frog: "beastFrog" };

/** What each beast's clips are called (see scripts/blender/beasts). */
export type BeastClip =
  "idle" | "love" | "run" | "walk" | "haul" | "thrown" | "attack" | "howl" | "hang" | "spit" | "tongue" | "leap";

export const useBeastRig = (kind: BeastKind): CreatureRig<BeastClip> => useCreatureRig<BeastClip>(MODELS[kind]);

export const EYES = {
  hungry: new Color("#ff1405").multiplyScalar(3.2),
  /** The she-frog's: the same red on eyes the size of a head. */
  brooding: new Color("#ff1405").multiplyScalar(0.35),
  loving: new Color("#ff4f9a").multiplyScalar(2.4),
  spider: new Color("#ff2408").multiplyScalar(2.6),
  frog: new Color("#c9d7a4").multiplyScalar(0.06),
};
