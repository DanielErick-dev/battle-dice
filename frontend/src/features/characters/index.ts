import { seatTeams } from "@/game/domain/core/teams";
import type { AbilityId } from "@/game/domain/abilities/ability";
import type { PlayerId } from "@/game/domain/types";
import type { CharacterDefinition } from "./types";
import { withCurrentIds } from "@/features/shared/renamed";
import { zarek } from "./sheets/zarek";
import { enchantress } from "./sheets/enchantress";
import { morwen } from "./sheets/morwen";
import { alchemist } from "./sheets/alchemist";
import { monk } from "./sheets/monk";
import { archer } from "./sheets/archer";
import { jester } from "./sheets/jester";
import { necromancer } from "./sheets/necromancer";
import { scribe } from "./sheets/scribe";
import { warden } from "./sheets/warden";
import { kage } from "./sheets/kage";
import { fairy } from "./sheets/fairy";
import { zephyr } from "./sheets/zephyr";
import { themis } from "./sheets/themis";
import { akane } from "./sheets/akane";
import { bjorn } from "./sheets/bjorn";
import { auric } from "./sheets/auric";
import { seraphiel } from "./sheets/seraphiel";
import { cronos } from "./sheets/cronos";
import { alva } from "./sheets/alva";
import { vinicius } from "./sheets/vinicius";

export type * from "./types";

/** Every character, made with Meshy AI (see `playable`), in picker order. The ids name the model files. */
export const CHARACTERS = {
  zarek,
  enchantress,
  morwen,
  alchemist,
  monk,
  archer,
  jester,
  necromancer,
  scribe,
  warden,
  kage,
  fairy,
  zephyr,
  themis,
  akane,
  bjorn,
  auric,
  seraphiel,
  cronos,
  alva,
  vinicius,
} as const satisfies Record<string, CharacterDefinition>;

export type CharacterId = keyof typeof CHARACTERS;

export const CHARACTER_IDS = Object.keys(CHARACTERS) as CharacterId[];
export const DEFAULT_CHARACTER_ID: CharacterId = "morwen";

export function isCharacterId(id: string): id is CharacterId {
  return Object.hasOwn(CHARACTERS, id);
}

function isPlayableCharacter(id: string): id is CharacterId {
  return isCharacterId(id) && CHARACTERS[id].playable;
}

/** At most this many players share a local match. */
export const MAX_LOCAL_PLAYERS = 8;

/**
 * The characters in a comma-separated list (as kept in the URL and the preferences): the playable
 * ones, at most MAX_LOCAL_PLAYERS, the default character when none is left.
 */
export function parseCharacterList(list: string): [CharacterId, ...CharacterId[]] {
  const [first = DEFAULT_CHARACTER_ID, ...rest] = withCurrentIds(list)
    .split(",")
    .filter(isPlayableCharacter)
    .slice(0, MAX_LOCAL_PLAYERS);
  return [first, ...rest];
}

/** The fallen forms, made once: the stage tells one definition from another by identity. */
const FALLEN_FORMS = new Map<CharacterId, CharacterDefinition>(
  CHARACTER_IDS.flatMap((id) => {
    const character: CharacterDefinition = CHARACTERS[id];
    const { fallenModel, fallenAbility, fallenWings, fallenCrown, fallenChair, fallenMenu } = character;
    if (!fallenModel || !fallenAbility) return [];
    const form: CharacterDefinition = {
      ...character,
      model: fallenModel,
      ability: fallenAbility,
      wings: fallenWings,
      crown: fallenCrown,
      chair: fallenChair,
      ...fallenMenu,
    };
    return [[id, form]];
  }),
);

export const hasFallenForm = (id: CharacterId): boolean => FALLEN_FORMS.has(id);

/** A character as the menus show them, in their second form when asked for and they have one. */
export function formOf(id: CharacterId, fallen: boolean): CharacterDefinition {
  return (fallen && FALLEN_FORMS.get(id)) || CHARACTERS[id];
}

/** A local player: their player id and name, the character they play and its ability. */
export interface RosterEntry {
  id: PlayerId;
  name: string;
  ability: AbilityId;
  character: CharacterId;
  /** Their team; left out when everyone plays for themselves. */
  team?: number | null;
  /** Their level in the Organizador (see NewPlayer). */
  level?: number | null;
  /** The outfit they wear (see looks/). */
  look?: string | null;
}

/** The player id is seat and character (`p2:morwen`), so the same character can be played more than once. */
export function rosterOf(characters: readonly CharacterId[], teamSize = 0): RosterEntry[] {
  const teams = seatTeams(characters.length, teamSize);
  return characters.map((character, index) => {
    const { name, ability } = CHARACTERS[character];
    const repeated = characters.filter((other) => other === character).length > 1;
    return {
      id: `p${index + 1}:${character}`,
      name: repeated ? `${name} ${index + 1}` : name,
      ability,
      character,
      team: teams[index],
    };
  });
}

/** The id of the character a local player plays: what follows the seat in their id (see rosterOf). */
export function characterIdFor(playerId: PlayerId): CharacterId | null {
  const id = playerId.slice(playerId.indexOf(":") + 1);
  return isCharacterId(id) ? id : null;
}

/** The character a local player plays. */
export function characterFor(playerId: PlayerId): CharacterDefinition | null {
  const id = characterIdFor(playerId);
  return id ? CHARACTERS[id] : null;
}

const FALLBACK_COLOR = "#38bdf8";

export function playerColor(playerId: PlayerId): string {
  return characterFor(playerId)?.color ?? FALLBACK_COLOR;
}
