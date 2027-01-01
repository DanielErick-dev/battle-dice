import { GameRuleError } from "../core/errors";
import { isPassive } from "../abilities/ability";
import type { AbilityId } from "../abilities/ability";
import { STARTING_ENERGY } from "../core/energy";
import { STARTING_HAND } from "../cards/hand";
import type { CardId } from "../cards/catalog";
import { buildDeck } from "../cards/decks";
import { placeHiddenTraps } from "../board/hiddenTraps";
import type { RandomSource } from "../core/random";
import type { Board } from "../board/types";
import { NO_ELEMENTALS, NO_TENZAI } from "../characters/tenzai/types";
import { NO_ALCHEMIST } from "../characters/alchemist/types";
import { NO_ALVA } from "../characters/alva/types";
import { NO_AKANE } from "../characters/akane/types";
import { NO_ZAREK } from "../characters/zarek/types";
import { NO_WARDEN } from "../characters/warden/types";
import { NO_AURIC } from "../characters/auric/types";
import { NO_SCRIBE } from "../characters/scribe/types";
import { NO_BJORN } from "../characters/bjorn/types";
import { NO_SERAPH } from "../characters/seraphiel/cards";
import { NO_ENCHANTRESS } from "../characters/enchantress/types";
import { NO_MORWEN } from "../characters/morwen/types";
import { NO_NECROMANCER } from "../characters/necromancer/types";
import type { GameState, Player, PlayerId } from "../core/state";

export interface NewPlayer {
  id: PlayerId;
  name: string;
  ability?: AbilityId | null;
  /** Their team; left out when everyone plays for themselves. */
  team?: number | null;
  /** Their level in the Organizador, which opens cards for their deck (see characterDeck). */
  level?: number | null;
  /** The outfit they wear (see Player.look). */
  look?: string | null;
}

/** A fresh match on `board`: players dealt in seat order first, then the hidden traps placed. */
export function openingState(
  board: Board,
  players: readonly NewPlayer[],
  decks: GameState["decks"],
  random: RandomSource,
): Omit<GameState, "rng"> {
  const dealt = players.map((player, index) => {
    const cards = decks[player.id];
    if (!cards) throw new GameRuleError("UNKNOWN_PLAYER");
    return dealPlayer(player, { startTile: board.startTile, cards, random, playsFirst: index === 0 });
  });
  return {
    board,
    players: dealt,
    decks,
    currentPlayerIndex: 0,
    status: "playing",
    winnerId: null,
    turn: 1,
    cardsPlayedThisTurn: 0,
    cardGivenThisTurn: false,
    abilityInUse: null,
    bonusTurn: false,
    pendingDiscard: null,
    pendingWard: null,
    pendingGrace: null,
    hiddenTraps: placeHiddenTraps(board, random),
    destroyedTraps: [],
    pinnedTraps: [],
    seals: [],
    specters: [],
    enchantedTiles: [],
    blackFlames: [],
    scarletFlames: [],
    voidScars: [],
    winter: null,
    floodedTiles: [],
    crystals: [],
    hellGates: [],
    elementals: NO_ELEMENTALS,
    inversion: null,
    pendingRaid: null,
    pendingBluff: null,
    beasts: [],
    souls: [],
    dead: [],
    pendingOmen: null,
  };
}

interface Deal {
  startTile: number;
  cards: readonly CardId[];
  random: RandomSource;
  /** The first turn is already under way: it counts towards the ability. */
  playsFirst: boolean;
}

function dealPlayer(
  { id, name, ability = null, team = null, look }: NewPlayer,
  { startTile, cards, random, playsFirst }: Deal,
): Player {
  const deck = buildDeck(cards, random);
  return {
    id,
    name,
    position: startTile,
    skipTurns: 0,
    energy: STARTING_ENERGY,
    energyCharge: 0,
    hand: deck.slice(0, STARTING_HAND),
    deck: deck.slice(STARTING_HAND),
    discard: [],
    graveyard: [],
    shielded: false,
    diceBoost: null,
    diceBonuses: [],
    ability,
    ...(look && { look }),
    team,
    abilityCharge: ability && playsFirst && !isPassive(ability) ? 1 : 0,
    silencedTurns: 0,
    spectralArmour: 0,
    divineAegis: 0,
    untamed: 0,
    blessings: [],
    reversedRolls: 0,
    snowbound: null,
    realmEntry: null,
    chargeHeld: 0,
    crown: null,
    chained: 0,
    zarek: NO_ZAREK,
    justiceMarks: 0,
    containedRolls: 0,
    burning: 0,
    burnedBy: null,
    akane: NO_AKANE,
    tenzai: NO_TENZAI,
    alchemist: NO_ALCHEMIST,
    alva: NO_ALVA,
    corrupted: 0,
    emp: 0,
    voidBound: null,
    // The opening turn is already under way: it counts towards No Trace, as towards the ability.
    warden: ability === "faceTheft" && playsFirst ? { ...NO_WARDEN, fadeClock: 1 } : NO_WARDEN,
    auric: NO_AURIC,
    soakedBy: null,
    scribe: NO_SCRIBE,
    prophecy: null,
    bjorn: NO_BJORN,
    moveDebt: 0,
    seraph: NO_SERAPH,
    charm: null,
    enchantress: NO_ENCHANTRESS,
    morwen: NO_MORWEN,
    necromancer: NO_NECROMANCER,
    plague: null,
    swallowed: null,
    luckRigged: false,
    hellWounds: [],
    soulMark: null,
  };
}
