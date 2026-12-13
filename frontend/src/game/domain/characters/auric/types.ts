import type { TileId } from "../../board/types";
import type { PlayerId } from "../../core/state";

/** Auric's own state on his Player (see characters/auric/); everyone else keeps NO_AURIC. */
export interface AuricState {
  /** His turn starts left under the Reverse Current (opponents rolling in the water walk back). */
  reverseRounds: number;
  /** His turn starts until the Sea Dragon leaps again; null until it is woken. */
  leviathan: number | null;
  /** His turn starts left before the Sunken Kingdom's tile at will can be flooded again (0 = ready). */
  floodRecharge: number;
}

export const NO_AURIC: AuricState = { reverseRounds: 0, leviathan: null, floodRecharge: 0 };

export type AuricEvent =
  /** `tiles` are flooded for good; `cleansed` lost someone's spell to the water, earning `energy`. */
  | {
      type: "tilesFlooded";
      playerId: PlayerId;
      tiles: readonly TileId[];
      cleansed: readonly TileId[];
      energy: number;
    }
  /** A whirlpool on `tile` pulled `pulled` into the water. */
  | { type: "whirlpoolPulled"; playerId: PlayerId; tile: TileId; pulled: readonly PlayerId[] }
  /** He rode the current `path` further, on top of his walk. */
  | { type: "tideSurfed"; playerId: PlayerId; path: readonly TileId[] }
  /** Stopped in the water: `playerId`'s next die is halved. */
  | { type: "playerSoaked"; playerId: PlayerId; owner: PlayerId; tile: TileId }
  /** After the halved die: `energy` taken from `from` and `charge` gained. */
  | { type: "tideToll"; playerId: PlayerId; from: PlayerId; energy: number; charge: number }
  | { type: "currentReversed"; playerId: PlayerId; rounds: number }
  /** Dived under at `from`, came up at `to`. */
  | { type: "tunnelDived"; playerId: PlayerId; from: TileId; to: TileId }
  /** The Sea Dragon leapt: `victims` lose a turn, `tiles` are flooded where its wave broke. */
  | { type: "leviathanLeapt"; playerId: PlayerId; victims: readonly PlayerId[]; tiles: readonly TileId[] }
  /** The Deluge washed every opponent's spell off the board. */
  | { type: "delugeCleansed"; playerId: PlayerId; tiles: readonly TileId[] };
