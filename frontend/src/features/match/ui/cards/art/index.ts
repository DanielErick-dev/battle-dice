import type { ReactNode } from "react";
import type { CardId } from "@/game/domain/cards/catalog";
import { commonArt } from "./common";
import { divineArt } from "./divine";
import { rewardArt } from "./rewards";
import { themisArt } from "./themis";
import { akaneArt } from "./akane";
import { zarekArt } from "./zarek";
import { tenzaiArt } from "./tenzai";
import { alchemistArt } from "./alchemist";
import { alvaArt } from "./alva";
import { kageArt } from "./kage";
import { fairyArt } from "./fairy";
import { wardenArt } from "./warden";
import { auricArt } from "./auric";
import { scribeArt } from "./scribe";
import { bjornArt } from "./bjorn";
import { seraphielArt } from "./seraphiel";
import { enchantressArt } from "./enchantress";
import { morwenArt } from "./morwen";
import { jesterArt } from "./jester";
import { necromancerArt } from "./necromancer";

/** Procedural artwork for each card (inline SVG, 100×70 viewBox): no image files or rights. */
export const ART: Readonly<Record<CardId, ReactNode>> = {
  ...commonArt,
  ...divineArt,
  ...rewardArt,
  ...themisArt,
  ...akaneArt,
  ...zarekArt,
  ...tenzaiArt,
  ...alchemistArt,
  ...alvaArt,
  ...kageArt,
  ...fairyArt,
  ...wardenArt,
  ...auricArt,
  ...scribeArt,
  ...bjornArt,
  ...enchantressArt,
  ...jesterArt,
  ...morwenArt,
  ...necromancerArt,
  ...seraphielArt,
};
