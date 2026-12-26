import type { AbilityId } from "../abilities/ability";
import type { BoardEvent } from "../board/events";
import type { TileId } from "../board/types";
import type { CardEvent } from "../cards/events";
import type { HellDebtEvent } from "../cards/hellDebt";
import type { AkaneEvent } from "../characters/akane/types";
import type { AlchemistEvent } from "../characters/alchemist/types";
import type { AlvaEvent } from "../characters/alva/types";
import type { ArcherEvent } from "../characters/archer/types";
import type { AuricEvent } from "../characters/auric/types";
import type { BjornEvent } from "../characters/bjorn/types";
import type { CronosEvent } from "../characters/cronos/types";
import type { EnchantressEvent } from "../characters/enchantress/types";
import type { FairyEvent } from "../characters/fairy/types";
import type { JesterEvent } from "../characters/jester/types";
import type { KageEvent } from "../characters/kage/types";
import type { MorwenEvent } from "../characters/morwen/types";
import type { NecromancerEvent } from "../characters/necromancer/types";
import type { ScribeEvent } from "../characters/scribe/types";
import type { SeraphielEvent } from "../characters/seraphiel/types";
import type { TenzaiEvent } from "../characters/tenzai/types";
import type { ThemisEvent } from "../characters/themis/types";
import type { WardenEvent } from "../characters/warden/types";
import type { ZarekEvent } from "../characters/zarek/types";
import type { AimWard } from "./playerStatus";
import type { PlayerId } from "./state";

/** What happened while resolving a command, in order: the UI animates them, a server will broadcast them. */
export type GameEvent =
  | TurnEvent
  | AbilityEvent
  | BoardEvent
  | CardEvent
  | HellDebtEvent
  | AkaneEvent
  | AlchemistEvent
  | AlvaEvent
  | ArcherEvent
  | AuricEvent
  | BjornEvent
  | CronosEvent
  | EnchantressEvent
  | FairyEvent
  | JesterEvent
  | KageEvent
  | MorwenEvent
  | NecromancerEvent
  | ScribeEvent
  | SeraphielEvent
  | TenzaiEvent
  | ThemisEvent
  | WardenEvent
  | ZarekEvent;

/** Rolling, moving and passing the turn. */
type TurnEvent =
  /** `value` is how far the player walks: the dice summed (or the higher when `best`), plus `bonus`. */
  | {
      type: "diceRolled";
      playerId: PlayerId;
      value: number;
      dice: readonly number[];
      best?: boolean;
      bonus?: number;
      /** Dormant Fury's, applied after the bonus. */
      multiplier?: number;
      /** Time Warp's reverse. */
      reversed?: boolean;
      /** On Akane's fire: `value` is already halved (rounded down). */
      halved?: boolean;
      /** Under Akane's Brilliant Impetus (its bonus is in `bonus`). */
      impetus?: boolean;
      /** Tenzai's Combustion Die went off: `value` is already multiplied by it. */
      combustion?: number;
    }
  /** `dash`: crossed in a flash of lightning (a Dormant Fury roll) rather than run. */
  | { type: "playerMoved"; playerId: PlayerId; path: readonly TileId[]; dash?: boolean }
  /** Knocked back tile by tile. */
  | {
      type: "playerPushed";
      playerId: PlayerId;
      by: PlayerId;
      path: readonly TileId[];
    }
  | { type: "extraTurnGranted"; playerId: PlayerId; tile: TileId }
  /** `turns` when more than one (a doubled rift); `by` when an opponent's card or turned verdict did it. */
  | { type: "skipTurnGained"; playerId: PlayerId; tile: TileId; turns?: number; by?: PlayerId }
  | { type: "turnSkipped"; playerId: PlayerId }
  | { type: "playerWon"; playerId: PlayerId }
  | { type: "turnChanged"; playerId: PlayerId }
  /** `playerId` ran out of time to play and lost the rest of the turn. */
  | { type: "turnTimedOut"; playerId: PlayerId }
  /** `playerId` resigned; playerWon follows. */
  | { type: "playerGaveUp"; playerId: PlayerId }
  | { type: "gameRestarted" };

/** Charging, using and turning away abilities, and the armour that turns them away. */
type AbilityEvent =
  | { type: "abilityReady"; playerId: PlayerId; ability: AbilityId }
  | { type: "abilityUsed"; playerId: PlayerId; ability: AbilityId }
  /** Spent for nothing; "away" when the target is out of reach (another realm). */
  | {
      type: "abilityBlocked";
      playerId: PlayerId;
      targetId: PlayerId;
      ability: AbilityId;
      ward: AimWard | "away";
    }
  | { type: "armourRaised"; playerId: PlayerId; turns: number }
  /** Spectral Armour turned away a seal, apparition or black fire. */
  | { type: "armourHeld"; playerId: PlayerId; tile: TileId };
