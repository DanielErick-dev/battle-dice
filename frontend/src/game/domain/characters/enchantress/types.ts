import type { AbilityId } from "../../abilities/ability";
import type { CardId } from "../../cards/catalog";
import type { PlayerId } from "../../core/ids";
import type { CardInstance } from "../../core/state";

/** Under the Crimson Enchantress's spell: `rounds` of the charmed one's turns left, the current one included. */
export interface Charm {
  by: PlayerId;
  rounds: number;
  /** Danced by her Crimson Ball: the next roll walks DIZZY_TILES fewer. */
  dizzy: boolean;
}

/** Her own state on her Player; everyone else keeps NO_ENCHANTRESS. */
export interface EnchantressState {
  /** The Love Shield she set face down: the next attack aimed at her strikes one of her charmed instead, or nobody. */
  loveShield: CardInstance | null;
}

export const NO_ENCHANTRESS: EnchantressState = { loveShield: null };

/** How a charm was cast, for the log and the voices. */
export type CharmCause = "near" | "aimed" | "kiss" | "ball" | "grandBall";

/** One charmed opponent's walk in her Ball: negative steps go back. */
export interface DanceStep {
  targetId: PlayerId;
  steps: number;
}

export type EnchantressEvent =
  /** `playerId` fell (further) under `by`'s charm: `rounds` is the total now, `gained` what this one added. */
  | { type: "charmed"; playerId: PlayerId; by: PlayerId; rounds: number; gained: number; cause: CharmCause }
  /** The charm wore off, or was `broken` (the Elixir of Life). */
  | { type: "charmFaded"; playerId: PlayerId; by: PlayerId; broken?: boolean }
  /** A charmed opponent rolled: it fed her ability. */
  | { type: "charmFed"; playerId: PlayerId; from: PlayerId; charge: number }
  /** "You can't attack the one you love": a charmed `playerId` aimed at her; the attack is lost and pays her. */
  | {
      type: "loveRefused";
      playerId: PlayerId;
      targetId: PlayerId;
      energyGained: number;
      cardId?: CardId;
      ability?: AbilityId;
    }
  /** The Love Shield set face down (only she sees it). */
  | { type: "loveShieldSet"; playerId: PlayerId }
  /** Her Love Shield turned `attackerId`'s attack onto the charmed `redirectedTo`, or stopped it (null). */
  | {
      type: "loveShieldStruck";
      playerId: PlayerId;
      attackerId: PlayerId;
      redirectedTo: PlayerId | null;
      cardId?: CardId;
      ability?: AbilityId;
    }
  /** The Crimson Ball (or the Grand Ball, `grand`): each charmed one walks their steps, one after another. */
  | { type: "crimsonBallDanced"; playerId: PlayerId; dance: readonly DanceStep[]; grand?: boolean }
  | { type: "crimsonBallEnded"; playerId: PlayerId }
  /** The Forced Waltz: two charmed ones trade places, tiles doing nothing. */
  | { type: "waltzForced"; playerId: PlayerId; first: PlayerId; second: PlayerId }
  /** The Borrowed Heart: `energy` taken from the charmed `from`. */
  | { type: "heartBorrowed"; playerId: PlayerId; from: PlayerId; energy: number };
