import type { TileId } from "../board/types";
import type { CardId } from "./catalog";
import type { AimWard } from "../core/playerStatus";
import type { CardInstance, PlayerId } from "../core/state";

/** Cards moving between deck, hand and discard pile, and being played. */
export type CardEvent =
  | { type: "cardDrawn"; playerId: PlayerId; card: CardInstance }
  | {
      type: "cardsFused";
      playerId: PlayerId;
      used: readonly string[];
      card: CardInstance;
    }
  | { type: "deckReshuffled"; playerId: PlayerId; size: number }
  /** Energy given up for a card off the deck (drawn as a cardDrawn right after). */
  | { type: "energySacrificed"; playerId: PlayerId; energy: number }
  /** The drawn card is among those the player can throw away. */
  | { type: "discardRequired"; playerId: PlayerId; card: CardInstance }
  | {
      type: "cardDiscarded";
      playerId: PlayerId;
      card: CardInstance;
      hand: readonly CardInstance[];
    }
  | {
      type: "cardPlayed";
      playerId: PlayerId;
      card: CardInstance;
      targetId: PlayerId | null;
      value: number | null;
      /** Forced out of their hand by the Cursed Hand Spasm: it cost them nothing. */
      free?: boolean;
    }
  /** Played and spent for nothing. */
  | {
      type: "cardBlocked";
      playerId: PlayerId;
      targetId: PlayerId;
      cardId: CardId;
      ward: AimWard;
    }
  /** With a `path` they walked there in a trance (Kage's Eternal Eclipse), through no portal. */
  | { type: "cardTeleported"; playerId: PlayerId; from: TileId; to: TileId; path?: readonly TileId[] }
  /** Random cards from `from`'s hand to `playerId`'s; `discarded` found the hand full. */
  | {
      type: "cardsStolen";
      playerId: PlayerId;
      from: PlayerId;
      cards: readonly CardInstance[];
      discarded: readonly CardInstance[];
    }
  /** Handed to a teammate; only the two of them see which card. */
  | { type: "cardGiven"; playerId: PlayerId; targetId: PlayerId; card: CardInstance; energy: number }
  /** Shared Breath: energy to a teammate, and a lost turn back when they had one (`freed`). */
  | { type: "breathShared"; playerId: PlayerId; targetId: PlayerId; energy: number; freed: boolean }
  /** Battle Cry: the whole team's next roll goes further (`targetIds` includes who shouted). */
  | { type: "battleCried"; playerId: PlayerId; targetIds: readonly PlayerId[]; bonus: number };
