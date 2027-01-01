import type { TileEffectKind, TileEffectView } from "../../../model/matchView";
import { boardCopy } from "./board";
import { abilitiesCopy } from "./abilities";
import { zarekCopy } from "./zarek";
import { fairyCopy } from "./fairy";
import { kageCopy } from "./kage";
import { seraphielCopy } from "./seraphiel";
import { themisCopy } from "./themis";
import { akaneCopy } from "./akane";
import { jesterCopy } from "./jester";
import { scribeCopy } from "./scribe";
import { wardenCopy } from "./warden";
import { auricCopy } from "./auric";
import { bjornCardsCopy } from "./bjornCards";
import { seraphCardsCopy } from "./seraphCards";
import { viniciusCopy } from "./vinicius";
import { tenzaiCopy } from "./tenzai";
import { alchemistCopy } from "./alchemist";
import { alvaCopy } from "./alva";
import { enchantressCopy } from "./enchantress";
import { alliesCopy } from "./allies";
import { hellDebtCopy } from "./hellDebt";
import { morwenCopy } from "./morwen";
import { necromancerCopy } from "./necromancer";
import type { Copy, CopyEntry } from "./types";

const EFFECT_COPY: Readonly<Record<TileEffectKind, CopyEntry>> = {
  ...boardCopy,
  ...abilitiesCopy,
  ...zarekCopy,
  ...fairyCopy,
  ...kageCopy,
  ...seraphielCopy,
  ...themisCopy,
  ...akaneCopy,
  ...jesterCopy,
  ...scribeCopy,
  ...wardenCopy,
  ...auricCopy,
  ...bjornCardsCopy,
  ...seraphCardsCopy,
  ...viniciusCopy,
  ...tenzaiCopy,
  ...alchemistCopy,
  ...alvaCopy,
  ...enchantressCopy,
  ...alliesCopy,
  ...hellDebtCopy,
  ...morwenCopy,
  ...necromancerCopy,
};

/** What the banner says for this effect. */
export function effectCopyOf(effect: TileEffectView): Copy {
  const entry = EFFECT_COPY[effect.kind];
  return typeof entry === "function" ? entry(effect) : entry;
}
