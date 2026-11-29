import type { TileId } from "../../board/types";
import type { Hidden } from "../../core/hidden";
import type { PlayerId } from "../../core/ids";

/** Blood and Ash Seals: the Flesh one strikes, the Ash one is a bluff that pays its writer. */
export type SealKind = "flesh" | "ash";

/** Only `owner` knows its `kind`; to everyone else both look alike (HIDDEN in their projected state). */
export interface Seal {
  tile: TileId;
  kind: SealKind | Hidden;
  owner: PlayerId;
}

/** The ten conditions a Blood Prophecy may set on its target's next turn. */
export type Clause =
  /** A die of 4 or more. */
  | "hasty"
  /** A die of 3 or less. */
  | "hesitant"
  /** One card or more played. */
  | "restless"
  /** No card played. */
  | "restrained"
  /** The ability used. */
  | "awakening"
  /** The ability charged and not used by the turn's end. */
  | "caution"
  /** Energy gained, or cards drawn or stolen. */
  | "ambition"
  /** Through or onto a tile with an effect, trap or spell. */
  | "misstep"
  /** Ending on a plain tile. */
  | "cleanGround"
  /** Through or onto a tile within 3 of another player. */
  | "approach";

/** What the prophesied turn did, filled in as it plays. */
export interface Tally {
  /** The die face (dice summed), null until thrown. */
  die: number | null;
  cards: number;
  ability: boolean;
  gained: boolean;
  misstep: boolean;
  approach: boolean;
}

/** A Blood Prophecy on a player: `armed` once their turn has begun; only `owner` knows the clauses. */
export interface Prophecy {
  owner: PlayerId;
  /** HIDDEN in everyone else's projected state. */
  clauses: readonly (Clause | Hidden)[];
  armed: boolean;
  tally: Tally;
}

/** The Flesh Scribe's own state on his Player (see characters/scribe/); everyone else keeps NO_SCRIBE. */
export interface ScribeState {
  /** Ink Drops for the Blood Prophecy, up to INK_MAX. */
  ink: number;
}

export const NO_SCRIBE: ScribeState = { ink: 0 };

export type ScribeEvent =
  /** Which seal is which stays the writer's secret. */
  | { type: "sealsWritten"; playerId: PlayerId; tiles: readonly TileId[] }
  /** Flesh: thrown back (playerPushed follows) and a card poisoned; Ash: the writer gains ink and energy. */
  | { type: "sealBroken"; playerId: PlayerId; owner: PlayerId; tile: TileId; kind: SealKind }
  | { type: "inkGained"; playerId: PlayerId; ink: number }
  /** Clauses stay the writer's secret: the target only learns they are under a prophecy. */
  | { type: "prophecyWritten"; playerId: PlayerId; targetId: PlayerId; clauses: number }
  /** At the end of the target's turn: `hits` clauses met, and what it cost them; which ones only the writer sees. */
  | {
      type: "prophecyJudged";
      playerId: PlayerId;
      owner: PlayerId;
      hits: number;
      clauses: readonly (Clause | Hidden)[];
      met: readonly (Clause | Hidden)[];
      energy: number;
      charge: number;
      surcharge: number;
    }
  /** Two Sealed Scrolls slipped into `targetId`'s hand, one of them false. */
  | { type: "contractSigned"; playerId: PlayerId; targetId: PlayerId }
  /** `count` cards in `playerId`'s hand turned poisonous (only they see which). */
  | { type: "cardsPoisoned"; playerId: PlayerId; owner: PlayerId; count: number }
  /** A scroll sacrificed: the true one tears the contract up, the false one spreads the poison. */
  | { type: "scrollBroken"; playerId: PlayerId; owner: PlayerId; genuine: boolean; forced: boolean }
  /** A poisoned card played: its effect turned on whoever played it. */
  | { type: "poisonBacklash"; playerId: PlayerId; cardId: string }
  /** Cursed Hand Spasm: `targetId` was made to play a random card. */
  | { type: "handSpasm"; playerId: PlayerId; targetId: PlayerId; cardId: string | null };
