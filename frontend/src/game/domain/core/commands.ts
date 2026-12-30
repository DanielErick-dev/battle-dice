import type { AbilityPower } from "../abilities/ability";
import type { CardId } from "../cards/catalog";
import type { PlayerId } from "./state";
import type { TileId, TimedBlessing } from "../board/types";
import type { Element } from "../characters/tenzai/types";
import type { Clause } from "../characters/scribe/types";
import type { DanceStep } from "../characters/enchantress/types";
import type { RouletteColour } from "../characters/jester/types";
import type { BeastKind, OmenAnswer } from "../characters/morwen/types";

export type GameCommand =
  | { type: "rollDice"; playerId: PlayerId }
  /** The turn's hourglass ran out: the turn is lost, as if they had rolled nothing. */
  | { type: "forfeitTurn"; playerId: PlayerId }
  /** Resigns, on anyone's turn: the match ends there and the opponent furthest along wins it. */
  | { type: "giveUp"; playerId: PlayerId }
  /** `targetId` for cards aimed at an opponent, `value` for cards that pick a die face. */
  | {
      type: "playCard";
      playerId: PlayerId;
      cardUid: string;
      targetId?: PlayerId;
      value?: number;
      /** Hand cards burnt to pay for a card that asks for them (see CardDefinition.sacrifices). */
      sacrificeUids?: readonly string[];
      /** What Tenzai's Elemental Exchange turns into. */
      element?: Element;
      /** The Flesh Scribe's prophecy clauses (Tampered Clause, Final Judgment of the Living Grimoire). */
      clauses?: readonly Clause[];
      /** Seraph's Judgment: the heaven blessings picked. */
      blessings?: readonly TimedBlessing[];
      /** The Grand Ball: each charmed opponent's steps. */
      dance?: readonly DanceStep[];
      /** The Jester's Roulette. */
      colour?: RouletteColour;
      /** Morwen's Whistle: which of her beasts acts (a frog also needs `targetId`). */
      beastId?: string;
      /** Morwen's Metamorphosis. */
      form?: BeastKind;
    }
  | { type: "discardCard"; playerId: PlayerId; cardUid: string }
  /** SACRIFICE_ENERGY for a card off the top of the deck, any time in the player's turn. */
  | { type: "sacrificeEnergy"; playerId: PlayerId }
  /** A card in hand to a teammate, for GIFT_ENERGY (see gift.ts). */
  | { type: "giveCard"; playerId: PlayerId; targetId: PlayerId; cardUid: string }
  /** See fusion.ts. */
  | { type: "fuseCards"; playerId: PlayerId; cardId: CardId }
  /** Reactive abilities answer a ward prompt instead; the optional fields are each ability's choice. */
  | ({ type: "activateAbility"; playerId: PlayerId } & AbilityChoice)
  /** The Shadow Warden fires the stolen ability in `slot` (both alike at once when `fuse`), with its own choice. */
  | ({ type: "useStolenAbility"; playerId: PlayerId; slot: number; fuse?: boolean } & AbilityChoice)
  /** The Flesh Scribe, with full ink: a Blood Prophecy of PROPHECY_CLAUSES clauses on `targetId`'s next turn. */
  | { type: "writeProphecy"; playerId: PlayerId; targetId: PlayerId; clauses: readonly Clause[] }
  /** Seraphiel's Celestial Echo: a heaven card in hand copied, or one of his blessings doubled. */
  | { type: "echoBlessing"; playerId: PlayerId; cardUid?: string; blessing?: TimedBlessing }
  /** Sacrificing one of the Sealed Scrolls in one's hand, for SCROLL_BREAK_ENERGY. */
  | { type: "breakScroll"; playerId: PlayerId; cardUid: string }
  /** Auric, in the Sunken Kingdom: one tile of the board flooded at will, once per turn. */
  | { type: "floodTile"; playerId: PlayerId; tile: TileId }
  /** Zarek sets down the Void's `index`th item: a harm opens a rift right after `tile`, a spell lands on it. */
  | { type: "placeVoid"; playerId: PlayerId; index: number; tile: TileId; doubled?: boolean }
  /** The Alchemist's pick from the graveyard her Condenser or her cards opened. */
  | { type: "raidGraveyard"; playerId: PlayerId; cardUids: readonly string[] }
  /** Deletes one of Unidade Alva's Corrupted Cards, sacrificing `cardUid` with it. */
  | { type: "purgeCorrupted"; playerId: PlayerId; cardUid: string }
  /** Handing over a card after playing one the Jester had bluffed. */
  | { type: "payBluff"; playerId: PlayerId; cardUid: string }
  | { type: "answerWard"; playerId: PlayerId; use: boolean }
  /** What Morwen's magic asked (see Omen). */
  | ({ type: "answerOmen"; playerId: PlayerId } & OmenAnswer)
  /** Whoever a Morwen's wolf is after, on their own turn: it does nothing this round. */
  | { type: "feedBeast"; playerId: PlayerId; beastId: string }
  /** A `blessing` on a blessing tile, a divine `cardId` on a relic. */
  | {
      type: "chooseGrace";
      playerId: PlayerId;
      blessing?: TimedBlessing;
      cardId?: CardId;
    }
  | { type: "restart" };

/** What an activated ability asks for, each field for the abilities named. */
export interface AbilityChoice {
  /** Discard pile cards (Resurrection). */
  cardUids?: readonly string[];
  /** Card Gamble (random when absent), Time Warp, Hell's Drag and Face Theft. */
  targetId?: PlayerId;
  /** Arrow Rain; traps by default. */
  volley?: "opponents" | "traps";
  /** Ocular Awakening, Time Warp and Card Gamble's pick. */
  power?: AbilityPower;
  flameTiles?: readonly TileId[];
  /** Crystal Fairy once Eternal Winter has begun. */
  frostTiles?: readonly TileId[];
  /** Zarek's Void, idle long enough: the tile whose spell it takes over. */
  seizeTile?: TileId;
  /** Tenzai's bending; earth also needs `wallTile`, water a `targetId`. */
  element?: Element;
  wallTile?: TileId;
  /** The Crimson Ball: each charmed opponent's steps (the ones left out stay put). */
  dance?: readonly DanceStep[];
  /** Morwen's call; a spider also needs `targetIds`, frogs `frogTiles`. */
  beast?: BeastKind;
  targetIds?: readonly PlayerId[];
  frogTiles?: readonly TileId[];
}
