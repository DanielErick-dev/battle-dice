import type { CardId } from "../../cards/catalog";
import type { PlayerId } from "../../core/ids";

/** Roulette: red is the even tiles, black the odd ones. */
export type RouletteColour = "red" | "black";

export type JesterEvent =
  /** `fortune`: thrown for that many cards instead of against an opponent. */
  | {
      type: "gambleRolled";
      playerId: PlayerId;
      value: number;
      won: boolean;
      fortune?: boolean;
      /** The All-in: thrown against everyone at once. */
      allIn?: boolean;
      /** What the die had shown before a Marked Card made it a jackpot. */
      rigged?: number;
    }
  /** The bet's energy; no `from`: it came from luck alone; no `to`: it's simply lost. The taker may lack room for it all. */
  | {
      type: "gambleEnergy";
      playerId: PlayerId;
      from: PlayerId | null;
      to: PlayerId | null;
      lost: number;
      gained: number;
    }
  /** Heads or Tails landing; `gained` is the energy heads paid. */
  | { type: "coinTossed"; playerId: PlayerId; heads: boolean; gained: number }
  /** Marked Card: her next die of fortune can't go wrong. */
  | { type: "luckRigged"; playerId: PlayerId }
  /** Only the one bluffing ever hears of it (see projection.ts). */
  | { type: "bluffPlanted"; playerId: PlayerId; targetId: PlayerId }
  /** `playerId` played a bluffed card: a card to hand over (asked next), `lost` energy, or tiles walked back. */
  | {
      type: "bluffCalled";
      playerId: PlayerId;
      by: PlayerId;
      cardId: CardId;
      penalty: "card" | "energy" | "tiles";
      lost: number;
    }
  | { type: "rouletteSpun"; playerId: PlayerId; colour: RouletteColour; won: boolean }
  /** `from`'s own card, just discarded, was turned into a shared-deck one for `playerId` (drawn right after). */
  | { type: "cardForged"; playerId: PlayerId; from: PlayerId; original: CardId };
