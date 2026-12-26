// Registry of abilities that ask something first; a new one gets its own file and a line here (see README).
import type { AbilityId } from "@/game/domain/abilities/ability";
import { arrowRain } from "./arrowRain";
import { beastCall } from "./beastCall";
import { resurrection } from "./cardChoices";
import { cardGamble } from "./cardGamble";
import { crimsonBall } from "./crimsonBall";
import { fourElements } from "./fourElements";
import { hellsDrag } from "./hellsDrag";
import { ocularAwakening } from "./ocularAwakening";
import { faceTheft } from "./faceTheft";
import { fairyBloom, theVoid } from "./placements";
import { poisonedContract } from "./poisonedContract";
import { timeWarp } from "./timeWarp";
import type { AbilityFlow } from "./types";

export const ABILITY_FLOWS: Partial<Readonly<Record<AbilityId, AbilityFlow>>> = {
  arrowRain,
  beastCall,
  cardGamble,
  crimsonBall,
  faceTheft,
  fairyBloom,
  fourElements,
  hellsDrag,
  ocularAwakening,
  poisonedContract,
  resurrection,
  theVoid,
  timeWarp,
};

export { placementOf } from "./placements";
export type { AbilityContext, AbilityScene, Placement } from "./types";
