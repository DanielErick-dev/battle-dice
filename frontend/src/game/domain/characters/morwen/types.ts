import type { TileId } from "../../board/types";
import type { AimWard } from "../../core/playerStatus";
import type { PlayerId } from "../../core/ids";
import type { Held } from "../../core/state";

export type BeastKind = "wolf" | "spider" | "frog";
export const BEASTS: readonly BeastKind[] = ["wolf", "spider", "frog"];

interface Creature {
  id: string;
  owner: PlayerId;
}

/** Hunts the leader: bites as their turn ends, unless fed. */
export interface Wolf extends Creature {
  kind: "wolf";
  /** "twin" is Prey Scent's, "cub" the Brood's: both on a clock; the grown one stays until it finishes a prey. */
  form: "grown" | "twin" | "cub";
  /** Picked as a turn ends, so whoever takes the lead always has a turn to feed it first. */
  prey: PlayerId | null;
  /** Rounds spent on each prey, kept when it turns to another and comes back. */
  rounds: Readonly<Record<PlayerId, number>>;
  fed: boolean;
  /** Its owner's turn starts left; null for the grown one. */
  roundsLeft: number | null;
}

/** Ties two rivals together (or slows a single one). */
export interface Spider extends Creature {
  kind: "spider";
  targets: readonly PlayerId[];
  roundsLeft: number;
  /** Rounds in a row with nobody in the web going back. */
  calm: number;
  /** Someone in it went back this round, which then counts for nothing. */
  stirred: boolean;
  /** It pulls everyone back on its own only once. */
  yanked: boolean;
  /** Where each one was last seen: what moved since drags the others. */
  spots: Readonly<Record<PlayerId, TileId>>;
  /** The Brood's spiderling, holding one more rival in the web. */
  cub: { target: PlayerId; roundsLeft: number } | null;
}

/** Mouth open on a fixed tile, swallowing whoever walks into it. */
export interface Frog extends Creature {
  kind: "frog";
  form: "grown" | "cub";
  tile: TileId;
  roundsLeft: number;
  /** Swallowed once already: they may pay their way past it. */
  eaten: readonly PlayerId[];
  /** On fire it swallows nobody; `doomed` once her turn came and the fire stayed: ash as that turn ends. */
  alight: { fire: FrogFire; doomed: boolean } | null;
}

export type FrogFire = "black" | "scarlet";

export type Beast = Wolf | Spider | Frog;

/** Morwen's own state on her Player; everyone else keeps NO_MORWEN. */
export interface MorwenState {
  /** Uses of her ability until the Voodoo Doll is back; 0 with it in hand. */
  doll: number;
  /** Crimson Moon: her turn starts left with nothing reaching her. */
  moon: number;
  /** As a spider, clung to a rival ahead who tows her along. */
  cling: { target: PlayerId; rounds: number } | null;
}

export const NO_MORWEN: MorwenState = { doll: 0, moon: 0, cling: null };

/** Inside a frog: off the board until their next turn starts. */
export interface Swallowed {
  beastId: string;
  /** Tiles they are spat back. */
  back: number;
}

/** What lay in wait on the tile she stopped on. */
export type DollHarm =
  | "trap"
  | "hiddenTrap"
  | "curse"
  | "skipTurn"
  | "scar"
  | "seal"
  | "snow"
  | "blackFire"
  | "scarletFire"
  | "water"
  | "inverted";

/** A question the match stops on. */
export type Omen =
  /** Hand the tile's harm to someone, or take it. */
  | { kind: "doll"; playerId: PlayerId; tile: TileId; harm: DollHarm; targetIds: readonly PlayerId[] }
  /** Feed the frog and walk the `rest`, or be swallowed again. */
  | { kind: "toll"; playerId: PlayerId; beastId: string; rest: number; cost: number }
  /** Which of her two frogs leaves. */
  | { kind: "farewell"; playerId: PlayerId; beastIds: readonly string[] }
  /** Tear the fire off her burning frogs, or let them go to ash. */
  | { kind: "douse"; playerId: PlayerId; beastIds: readonly string[]; cost: number }
  /** Under the Crimson Moon: which of the two dice counts. */
  | { kind: "dice"; playerId: PlayerId; dice: readonly number[] };

export type PendingOmen = Omen & Held & { endsTurn: boolean; extraTurn: boolean };

export interface OmenAnswer {
  /** doll: who takes the harm; left out, she does. */
  targetId?: PlayerId;
  /** toll, douse */
  pay?: boolean;
  /** farewell: the frog that leaves. */
  beastId?: string;
  /** dice */
  value?: number;
}

export interface Dragged {
  playerId: PlayerId;
  path: readonly TileId[];
}

export type MorwenEvent =
  /** Out of a portal on `tile`, already after `preyId`; `form` tells the Brood's and Prey Scent's apart. */
  | {
      type: "wolfSummoned";
      playerId: PlayerId;
      beastId: string;
      form: Wolf["form"];
      preyId: PlayerId | null;
      tile: TileId;
    }
  | { type: "wolfTurned"; owner: PlayerId; beastId: string; preyId: PlayerId | null }
  /** `round` of the prey's WOLF_ROUNDS. */
  | {
      type: "wolfBit";
      playerId: PlayerId;
      by: PlayerId;
      beastId: string;
      path: readonly TileId[];
      round: number;
    }
  | { type: "wolfRepelled"; playerId: PlayerId; by: PlayerId; beastId: string; ward: AimWard }
  /** Content for the round: the bite never came. */
  | { type: "wolfSated"; playerId: PlayerId; owner: PlayerId; beastId: string }
  | { type: "beastFed"; playerId: PlayerId; owner: PlayerId; beastId: string; beast: BeastKind; energy: number }
  | {
      type: "spiderSummoned";
      playerId: PlayerId;
      beastId: string;
      targetIds: readonly PlayerId[];
      dragged: readonly Dragged[];
    }
  | { type: "spiderlingTied"; playerId: PlayerId; beastId: string; targetId: PlayerId; dragged: readonly Dragged[] }
  | { type: "spiderlingLeft"; owner: PlayerId; beastId: string; targetId: PlayerId }
  /** Someone in the web moved and the thread took `playerId` along. */
  | { type: "webTugged"; playerId: PlayerId; by: PlayerId; owner: PlayerId; beastId: string; path: readonly TileId[] }
  | { type: "webYanked"; owner: PlayerId; beastId: string; tiles: number; dragged: readonly Dragged[] }
  | { type: "frogsSummoned"; playerId: PlayerId; frogs: readonly { beastId: string; tile: TileId; cub: boolean }[] }
  /** `path`: pulled in by the tongue (the Whistle) rather than walking in. */
  | {
      type: "frogSwallowed";
      playerId: PlayerId;
      owner: PlayerId;
      beastId: string;
      tile: TileId;
      path?: readonly TileId[];
    }
  | { type: "frogSpat"; playerId: PlayerId; owner: PlayerId; beastId: string; path: readonly TileId[] }
  /** Fire lit under it; whoever is inside comes out next. */
  | { type: "frogIgnited"; owner: PlayerId; beastId: string; tile: TileId; fire: FrogFire }
  | { type: "frogFled"; owner: PlayerId; beastId: string; from: TileId; to: TileId }
  | { type: "frogsDoused"; playerId: PlayerId; beastIds: readonly string[]; energy: number }
  /** `snapped`: the web broke before its time; `burnt`: gone to ash. */
  | { type: "beastLeft"; owner: PlayerId; beastId: string; beast: BeastKind; snapped?: boolean; burnt?: boolean }
  | { type: "omenAsked"; playerId: PlayerId; omen: Omen }
  /** The doll took the pins: `targetId` suffers the harm of her `tile`. */
  | { type: "dollStruck"; playerId: PlayerId; targetId: PlayerId; tile: TileId; harm: DollHarm }
  /** `targetId` was protected: the doll is spent and the harm is hers after all. */
  | { type: "dollFailed"; playerId: PlayerId; targetId: PlayerId; tile: TileId; harm: DollHarm }
  | { type: "dollReturned"; playerId: PlayerId }
  /** A beast's thread or teeth kept them out of the portal. */
  | { type: "portalBarred"; playerId: PlayerId; tile: TileId; beast: BeastKind }
  | { type: "beastWhistled"; playerId: PlayerId; beastId: string; beast: BeastKind }
  | { type: "morwenShifted"; playerId: PlayerId; form: BeastKind }
  | { type: "morwenLeapt"; playerId: PlayerId; from: TileId; to: TileId }
  | { type: "morwenClung"; playerId: PlayerId; targetId: PlayerId; rounds: number }
  | { type: "morwenTowed"; playerId: PlayerId; targetId: PlayerId; path: readonly TileId[] }
  | { type: "clingEnded"; playerId: PlayerId }
  | { type: "crimsonMoonRose"; playerId: PlayerId; rounds: number }
  | { type: "crimsonMoonSet"; playerId: PlayerId };
