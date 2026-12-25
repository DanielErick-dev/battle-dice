import type { CardId } from "../../cards/catalog";
import type { PlayerId } from "../../core/ids";

export type JesterEvent =
  /** `fortune`: thrown for that many cards instead of against an opponent. */
  | { type: "gambleRolled"; playerId: PlayerId; value: number; won: boolean; fortune?: boolean }
  /** `from`'s own card, just discarded, was turned into a shared-deck one for `playerId` (drawn right after). */
  | { type: "cardForged"; playerId: PlayerId; from: PlayerId; original: CardId };
