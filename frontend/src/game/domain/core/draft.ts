import type { Threat, TileId } from "../board/types";
import type { ScarletFlame } from "../characters/akane/types";
import type { EnchantedTile, Winter } from "../characters/fairy/types";
import type { BlackFlame } from "../characters/kage/types";
import type { Seal } from "../characters/scribe/types";
import type { Specter } from "../characters/warden/types";
import type { VoidScar } from "../characters/zarek/types";
import type { Elementals } from "../characters/tenzai/types";
import type { Inversion } from "../characters/alchemist/types";
import type { IceCrystal } from "../characters/bjorn/types";
import type { HellGate } from "../characters/seraphiel/types";
import type { Beast, Omen } from "../characters/morwen/types";
import type { Soul, Undead } from "../characters/necromancer/types";
import type { GameEvent } from "./events";
import type { CardInstance, GameState, Player, PlayerId } from "./state";
import type { RandomSource } from "./random";

/** Mutable working copy the rules write to in sequence; the command then seals it into the next state. */
export interface Draft {
  readonly state: GameState;
  players: Player[];
  events: GameEvent[];
  extraTurn: boolean;
  /** Cards that came to a full hand, in order, each waiting for a discard (see PendingDiscard). */
  overflow: OverflowCard[];
  /** Resolving stops here until the player answers. */
  pendingWard: { tile: TileId; threat: Threat } | null;
  /** Resolving stops here until Seraphiel picks. */
  pendingGrace: { tile: TileId; offer: "blessing" | "relic" } | null;
  hiddenTraps: TileId[];
  destroyedTraps: TileId[];
  pinnedTraps: TileId[];
  seals: Seal[];
  specters: Specter[];
  enchantedTiles: EnchantedTile[];
  blackFlames: BlackFlame[];
  scarletFlames: ScarletFlame[];
  winter: Winter | null;
  voidScars: VoidScar[];
  elementals: Elementals;
  inversion: Inversion | null;
  /** The Alchemist is to pick from a graveyard; settle turns it into a PendingRaid. */
  raid: { owner: PlayerId; picks: number; own: boolean } | null;
  floodedTiles: TileId[];
  crystals: IceCrystal[];
  hellGates: HellGate[];
  beasts: Beast[];
  souls: Soul[];
  dead: Undead[];
  /** What stirTheDead has read of this command so far, and where it left everyone. */
  afterlife?: {
    read: number;
    spots: Readonly<Record<PlayerId, TileId>>;
    /** Turns each one still had to sit out. */
    skips: Readonly<Record<PlayerId, number>>;
  };
  /** Asked during this command; settle turns it into a PendingOmen. */
  omen: Omen | null;
  /** For reshuffles and moving sprung hidden traps. */
  random: RandomSource;
  /** Set while the Enchantress's Ball moves her charmed: stopping near her charms no more. */
  charmPaused?: boolean;
  /** The card just played gave the turn's card back (the Jester's heads). */
  freeCard?: boolean;
  /** The card just played took the place of the roll (Morwen's Metamorphosis). */
  turnSpent?: boolean;
  /** Whoever went back at any point of this command, even if they end it further on (Morwen's spider). */
  wentBack?: Set<PlayerId>;
  /** Someone played a bluffed card and owes one; settle turns it into a PendingBluff. */
  bluff?: { playerId: PlayerId; by: PlayerId };
}

interface OverflowCard {
  playerId: PlayerId;
  card: CardInstance;
}

export function startDraft(state: GameState, random: RandomSource): Draft {
  return {
    state,
    players: [...state.players],
    events: [],
    extraTurn: false,
    overflow: [],
    pendingWard: null,
    pendingGrace: null,
    hiddenTraps: [...state.hiddenTraps],
    destroyedTraps: [...state.destroyedTraps],
    pinnedTraps: [...state.pinnedTraps],
    seals: [...state.seals],
    specters: [...state.specters],
    enchantedTiles: [...state.enchantedTiles],
    blackFlames: [...state.blackFlames],
    scarletFlames: [...state.scarletFlames],
    winter: state.winter,
    voidScars: [...state.voidScars],
    elementals: state.elementals,
    inversion: state.inversion,
    raid: null,
    floodedTiles: [...state.floodedTiles],
    crystals: [...state.crystals],
    hellGates: [...state.hellGates],
    beasts: [...state.beasts],
    souls: [...state.souls],
    dead: [...state.dead],
    omen: null,
    random,
  };
}

/** The command sets the turn and pending fields itself. */
export function draftState(draft: Draft): GameState {
  return {
    ...draft.state,
    players: draft.players,
    hiddenTraps: draft.hiddenTraps,
    destroyedTraps: draft.destroyedTraps,
    pinnedTraps: draft.pinnedTraps,
    seals: draft.seals,
    specters: draft.specters,
    enchantedTiles: draft.enchantedTiles,
    blackFlames: draft.blackFlames,
    scarletFlames: draft.scarletFlames,
    winter: draft.winter,
    voidScars: draft.voidScars,
    elementals: draft.elementals,
    inversion: draft.inversion,
    floodedTiles: draft.floodedTiles,
    crystals: draft.crystals,
    hellGates: draft.hellGates,
    beasts: draft.beasts,
    souls: draft.souls,
    dead: draft.dead,
  };
}

export function playerIn(draft: Draft, playerId: PlayerId): Player {
  const player = draft.players.find((candidate) => candidate.id === playerId);
  if (!player) throw new Error(`Unknown player ${playerId}`);
  return player;
}

export function updatePlayer(draft: Draft, playerId: PlayerId, patch: (player: Player) => Partial<Player>): void {
  draft.players = draft.players.map((player) => {
    if (player.id !== playerId) return player;
    const next = { ...player, ...patch(player) };
    if (next.position < player.position) (draft.wentBack ??= new Set()).add(playerId);
    return next;
  });
}

export function moveTo(draft: Draft, playerId: PlayerId, position: TileId): void {
  updatePlayer(draft, playerId, () => ({ position }));
}
