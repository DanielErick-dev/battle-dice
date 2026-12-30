import type { AbilityId } from "../../abilities/ability";
import type { TileId } from "../../board/types";
import type { PlayerId } from "../../core/state";

/** Shadow traps: Ghost Trap's rob a card and energy, the Faceless Eclipse's take a turn. */
export type SpecterKind = "shadow" | "eclipse";

/** A shadow trap: strikes whoever else walks through or stops on its tile; only its owner sees it. */
export interface Specter {
  tile: TileId;
  kind: SpecterKind;
  owner: PlayerId;
}

/** The Shadow Warden's own state on his Player (see characters/warden/); everyone else keeps NO_WARDEN. */
export interface WardenState {
  /** His own turns started since No Trace last faded him (it does at FADE_EVERY). */
  fadeClock: number;
  /** His own turn starts left unseen; the Hollow Clone keeps him unseen on its own. */
  shadow: number;
  /** Abilities Face Theft took, oldest first, at most STOLEN_SLOTS; each comes charged. */
  stolen: readonly AbilityId[];
  /** Where his Hollow Clone stands, the decoy everyone else sees in his place. */
  clone: TileId | null;
  /** Hollow Mirror armed: the next stolen ability he uses this turn stays in its slot. */
  mirrored: boolean;
  /** A stolen ability went off this turn: one per turn, unless mirrored. */
  stoleThisTurn: boolean;
}

export const NO_WARDEN: WardenState = {
  fadeClock: 0,
  shadow: 0,
  stolen: [],
  clone: null,
  mirrored: false,
  stoleThisTurn: false,
};

export type WardenEvent =
  /** `tiles` hold the new shadow traps: only their owner learns where (see projection). */
  | { type: "spectersSummoned"; playerId: PlayerId; kind: SpecterKind; tiles: readonly TileId[] }
  /** A shadow trap went off (its card follows as cardsStolen); an eclipse one takes a turn and charges the owner. */
  | {
      type: "specterStruck";
      playerId: PlayerId;
      owner: PlayerId;
      tile: TileId;
      kind: SpecterKind;
      energyTaken: number;
      chargeGained: number;
    }
  /** Unseen: by No Trace (`passive`), a card, or the Hollow Clone (`clone` set). */
  | { type: "wardenFaded"; playerId: PlayerId; rounds: number; passive: boolean; clone?: TileId }
  /** Robbed by `by` walking past unseen; no tile, or it would tell where he is. */
  | { type: "pocketPicked"; playerId: PlayerId; by: PlayerId; energy: number }
  | { type: "wardenRevealed"; playerId: PlayerId; tile: TileId }
  /** Face Theft: `ability` taken from `targetId` into a slot. */
  | { type: "faceStolen"; playerId: PlayerId; targetId: PlayerId; ability: AbilityId }
  /** A stolen ability fired: twice when `fused` (two alike spent at once), kept in its slot when `mirrored`. */
  | { type: "stolenUsed"; playerId: PlayerId; ability: AbilityId; fused: boolean; mirrored: boolean }
  | { type: "mirrorArmed"; playerId: PlayerId }
  /** Faceless Eclipse: `victims` lose their charge and some energy and cards (cardsStolen follows for each). */
  | { type: "eclipseFell"; playerId: PlayerId; victims: readonly PlayerId[] }
  /** His decoy took its own roll. */
  | { type: "cloneWalked"; playerId: PlayerId; die: number; path: readonly TileId[] }
  /** Struck by `by`'s aimed card or ability (spent on it), or dispersed by his own map change (`by` himself). */
  | { type: "cloneShattered"; playerId: PlayerId; by: PlayerId; tile: TileId };
