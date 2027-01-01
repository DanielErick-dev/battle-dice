import type { TileId } from "../../board/types";
import type { PlayerId } from "../../core/ids";

/** What a fall leaves behind, floating where it happened until someone raises the dead. */
export interface Soul {
  tile: TileId;
  /** Whose it was: it keeps their colour. */
  of: PlayerId;
}

/** A skeleton out on the main path. */
export interface Undead {
  id: string;
  owner: PlayerId;
  tile: TileId;
  /** Whose soul got up in it. */
  of: PlayerId;
}

/** Every tile its carrier stops on gains a soul, until they walk past someone else. */
export interface Plague {
  by: PlayerId;
  /** The carrier's turns left. */
  rounds: number;
}

/** The Necromancer's own state on his Player; everyone else keeps NO_NECROMANCER. */
export interface NecromancerState {
  /** His turns left on the Colossus's shoulder. */
  colossus: number;
  /** His turns left of the Night of the Dead. */
  night: number;
}

export const NO_NECROMANCER: NecromancerState = { colossus: 0, night: 0 };

export interface March {
  id: string;
  path: readonly TileId[];
}

export type NecromancerEvent =
  /** `playerId` fell and left it on `tile`. */
  | { type: "soulReleased"; playerId: PlayerId; tile: TileId }
  | { type: "deadRaised"; playerId: PlayerId; dead: readonly Undead[] }
  /** Dust: past the limit of them, or at the finish. */
  | { type: "deadCrumbled"; owner: PlayerId; ids: readonly string[] }
  | { type: "deadMarched"; owner: PlayerId; marches: readonly March[] }
  /** `dice`: theirs, then the skeleton's; `won` is theirs. */
  | {
      type: "deadDuel";
      playerId: PlayerId;
      owner: PlayerId;
      deadId: string;
      tile: TileId;
      dice: readonly [number, number];
      won: boolean;
    }
  /** `from`: whoever walked past them and is rid of it. */
  | { type: "plagueCaught"; playerId: PlayerId; by: PlayerId; rounds: number; from: PlayerId | null }
  | { type: "plagueEnded"; playerId: PlayerId }
  /** Sent back or into hell, he gets up in that skeleton instead. */
  | { type: "necromancerReborn"; playerId: PlayerId; deadId: string; from: TileId; to: TileId }
  /** His old body stays at `from`, one of the dead. */
  | { type: "bodySwapped"; playerId: PlayerId; deadId: string; from: TileId; to: TileId }
  /** Each one pulled along `path` to a trap, which then goes off. */
  | {
      type: "graveHandsRose";
      playerId: PlayerId;
      dragged: readonly { playerId: PlayerId; path: readonly TileId[] }[];
    }
  | { type: "colossusRose"; playerId: PlayerId; ids: readonly string[]; rounds: number }
  | { type: "colossusFell"; playerId: PlayerId }
  | { type: "nightOfDeadFell"; playerId: PlayerId; rounds: number }
  | { type: "nightOfDeadEnded"; playerId: PlayerId };
