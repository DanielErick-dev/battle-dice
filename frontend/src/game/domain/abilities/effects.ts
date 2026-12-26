import { bloom } from "../characters/fairy/bloom";
import { crimsonBall } from "../characters/enchantress/ball";
import { bendElement } from "../characters/tenzai/elements";
import { freezeTiles } from "../characters/fairy/winter";
import { abyssalDominion } from "../characters/auric/tide";
import { hellsDrag } from "../characters/seraphiel/seraph";
import { callBeast } from "../characters/morwen/morwen";
import { fireZone } from "../characters/akane/fire";
import { lightFlames, raiseArmour } from "../characters/kage/flames";
import { loseArrowRain } from "../characters/archer/arrowRain";
import { empPulse } from "../characters/alva/systems";
import { playCardGamble } from "../characters/jester/cardGamble";
import { resurrectCards } from "../characters/necromancer/resurrection";
import { seize } from "../characters/zarek/seize";
import { seraphielBlessing } from "../characters/seraphiel/blessing";
import { stealFace } from "../characters/warden/faceTheft";
import { timeWarp } from "../characters/cronos/timeWarp";
import { INVERSION_TURNS, startInversion } from "../characters/alchemist/inversion";
import { unleash } from "../characters/bjorn/untamed";
import { signContract } from "../characters/scribe/contract";
import type { AbilityId } from "./ability";
import type { PlayerId } from "../core/state";
import type { CommandOf, GameDependencies } from "../handlers/types";
import type { Draft } from "../core/draft";

type AbilityEffect = (
  draft: Draft,
  playerId: PlayerId,
  choice: CommandOf<"activateAbility">,
  deps: GameDependencies,
) => void;

/** What each activated ability does; null for those that only boost the turn or answer the board's prompts. */
export const ABILITY_EFFECTS: Readonly<Record<AbilityId, AbilityEffect | null>> = {
  doubleCast: null,
  crimsonBall: (draft, playerId, { dance }) => crimsonBall(draft, playerId, dance),
  fourElements: (draft, playerId, choice) => bendElement(draft, playerId, choice),
  dormantFury: null,
  silentVerdict: null,
  weeding: null,
  fireZone: (draft, playerId) => fireZone(draft, playerId),
  beastCall: (draft, playerId, choice) => callBeast(draft, playerId, choice),
  seraphielBlessing: (draft, playerId) => seraphielBlessing(draft, playerId),
  hellsDrag: (draft, playerId, { targetId }) => hellsDrag(draft, playerId, targetId),
  abyssalDominion: (draft, playerId) => abyssalDominion(draft, playerId),
  untamed: (draft, playerId) => unleash(draft, playerId),
  timeWarp: (draft, playerId, { power, targetId }) => timeWarp(draft, playerId, power, targetId),
  empPulse: (draft, playerId) => empPulse(draft, playerId),
  grandInversion: (draft, playerId) => startInversion(draft, playerId, INVERSION_TURNS),
  resurrection: (draft, playerId, { cardUids = [] }) => resurrectCards(draft, playerId, cardUids),
  poisonedContract: (draft, playerId, { targetId }) => signContract(draft, playerId, targetId),
  faceTheft: (draft, playerId, { targetId }) => stealFace(draft, playerId, targetId),
  arrowRain: (draft, playerId, { volley }) => loseArrowRain(draft, playerId, volley),
  cardGamble: (draft, playerId, { targetId, power }, deps) =>
    playCardGamble(draft, playerId, deps.rollDice, targetId, power),
  fairyBloom: (draft, playerId, { frostTiles = [] }) =>
    draft.winter ? freezeTiles(draft, playerId, frostTiles) : bloom(draft, playerId),
  theVoid: (draft, playerId, { seizeTile }) => seize(draft, playerId, seizeTile),
  ocularAwakening: (draft, playerId, { power, flameTiles = [] }) =>
    power === "armour" ? raiseArmour(draft, playerId) : lightFlames(draft, playerId, flameTiles),
};
