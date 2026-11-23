import type { TileId } from "../../board/types";
import type { PlayerId } from "../../core/ids";

/** Bjorn's own state on his Player; everyone else keeps NO_BJORN. */
export interface BjornState {
  /** Own turns left (the current one counted) under Double Impact: his trample throws twice as far. */
  doubleImpact: number;
}

export const NO_BJORN: BjornState = { doubleImpact: 0 };

/** One of the Glacial Seismic Punch's ice crystals: an opponent walking onto it is thrown back. */
export interface IceCrystal {
  tile: TileId;
  owner: PlayerId;
  /** Its owner's turn starts left. */
  roundsLeft: number;
}

export type BjornEvent =
  | { type: "untamedUnleashed"; playerId: PlayerId; turns: number }
  /** Comes between the playerMoved up to `tile` and the one for the rest of the walk. */
  | {
      type: "playerTrampled";
      playerId: PlayerId;
      by: PlayerId;
      tile: TileId;
      path: readonly TileId[];
      /** Sitting out lost turns (see isSeated): they get up to be shoved. */
      seated: boolean;
      /** Knocked by Akane's Impetus: they catch fire too (a playerIgnited follows). */
      burning?: boolean;
      /** Brute Force: energy Bjorn tore from them. */
      energyTaken?: number;
    }
  | { type: "doubleImpactReady"; playerId: PlayerId }
  | { type: "crystalsRaised"; playerId: PlayerId; tiles: readonly TileId[] }
  /** `playerId` walked onto a crystal on `tile` and was thrown back along `path`. */
  | { type: "crystalShattered"; playerId: PlayerId; owner: PlayerId; tile: TileId; path: readonly TileId[] }
  | { type: "crystalsMelted"; owner: PlayerId; tiles: readonly TileId[] }
  /** Glacial Weight: `debt` tiles to come off `playerId`'s next rolls. */
  | { type: "moveDebtGained"; playerId: PlayerId; by: PlayerId; debt: number }
  /** `absorbed` tiles of a roll paid towards the debt. */
  | { type: "moveDebtPaid"; playerId: PlayerId; absorbed: number; left: number };
