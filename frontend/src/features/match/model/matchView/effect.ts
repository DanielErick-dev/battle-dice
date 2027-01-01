import type { HellWound } from "@/game/domain/cards/hellDebt";
import type { RouletteColour } from "@/game/domain/characters/jester/types";
import type { BeastKind, DollHarm, MorwenEvent, Wolf } from "@/game/domain/characters/morwen/types";
import type { NecromancerEvent } from "@/game/domain/characters/necromancer/types";
import type { InvertedOutcome } from "@/game/domain/characters/alchemist/types";
import type { AbilityId } from "@/game/domain/abilities/ability";
import type { AimWard } from "@/game/domain/core/playerStatus";
import type { CardId } from "@/game/domain/cards/catalog";
import type {
  Blessing,
  CardInstance,
  Crown,
  PlayerId,
  RealmKind,
  SealKind,
  SpecterKind,
  TileId,
  TrapCurse,
  TrapWard,
  VoidItem,
  Element,
} from "@/game/domain/types";

export type TileEffectKind =
  | "portal"
  | "trap"
  | "hiddenTrap"
  | "advance"
  | "extraTurn"
  | "skipTurn"
  | "turnSkipped"
  /** Zarek's Void at work: shown over Zarek. */
  | "voidSwallowed"
  | "riftOpened"
  | "voidCast"
  | "voidSeized"
  | "voidEchoed"
  /** A lost turn in the fairy's snow: `count` energy went to her. */
  | "snowDrained"
  | "trapBlocked"
  | "trapCurse"
  | "realmEnter"
  | "blessing"
  | "teleport"
  | "abilityReady"
  | "abilityUsed"
  | "gamble"
  /** The bet's energy changing hands. */
  | "gambleEnergy"
  /** The Jester's coin in the air, then landed. */
  | "coinToss"
  | "coinLanded"
  /** The Marked Card kept, or (with `rigged`) turning a losing die. */
  | "luckRigged"
  | "rouletteSpin"
  | "rouletteLanded"
  | "bluffCalled"
  /** Shown over the Jester. */
  | "forged"
  | "seal"
  | "enchanted"
  | "flames"
  /** Shown over the Crystal Fairy. */
  | "winter"
  | "armour"
  | "cleansed"
  /** Shown over the one sent flying. */
  | "trampled"
  /** Kage Rubra's Susanoo threw someone back; shown over the one thrown. */
  | "repelled"
  /** Kage Rubra's trump. */
  | "eternalEclipse"
  | "susanooSword"
  | "amaterasuBreeze"
  /** Shown over whoever her eclipse walks into the black fire. */
  | "entranced"
  | "timeBent"
  | "specter"
  /** Seraphiel set foot in hell. */
  | "fallen"
  | "crown"
  /** The Fallen Angel on a celestial portal: heaven stays shut and its chains hold him. */
  | "heavenBarred"
  | "dragged"
  /** Shown over whoever aimed it. */
  | "abilityBlocked"
  /** Themis's Silent Verdict, shown over the one judged. */
  | "verdict"
  /** A Mark of Justice on whoever attacked (or was branded by her card). */
  | "marked"
  /** Blind Justice sets everyone walking; shown over Themis. */
  | "marched"
  /** The Containment Decree caps the opponents' dice; shown over Themis. */
  | "decree"
  /** The Final Judgment's Die of Justice; shown over Themis, `count` the tiles she leaps. */
  | "judgment"
  /** The hourglass ran out on the player: the turn is lost. */
  | "timedOut"
  /** The player resigned the match. */
  | "gaveUp"
  /** Akane's Fire Zone (or Scarlet Fever's tiles) caught; shown over Akane, `count` the tiles. */
  | "scarletLit"
  /** Someone caught Akane's fire; shown over them. */
  | "ignited"
  /** Water or a herb put the fire out; shown over the first one. */
  | "quenched"
  /** Akane's Inner Flame grew; `count` the flames. */
  | "kindled"
  /** Brilliant Impetus unleashed; `count` the rolls it lasts. */
  | "impetus"
  /** Ember Step slid him on through the fire. */
  | "emberSlid"
  /** Hot Blood's blast; `count` the tiles each was thrown back. */
  | "hotBlood"
  /** Pure Fuel; `count` the rolls. */
  | "fuel"
  /** Ember Step played: waiting on the roll. */
  | "emberStep"
  /** Scarlet Supernova; `count` the tiles he leaps. */
  | "supernova"
  | "weeded"
  | "burntRoll"
  | "fireFed"
  /** Tenzai bent an element (`element`), over him. */
  | "elementBent"
  /** A new element joined his orbit; `count` the orbit's size. */
  | "attuned"
  /** All four elements: the Convergence. */
  | "convergence"
  /** `count` the wall's hp. */
  | "wallRaised"
  | "wallStrengthened"
  /** Over whoever ran into it; `count` the hp left. */
  | "wallHit"
  | "wallCrumbled"
  /** `count` the rounds it holds. */
  | "tetherBound"
  /** Over Tenzai; `count` the tiles he was pulled. */
  | "tetherPulled"
  | "tetherSwapped"
  | "combustionReady"
  /** `count` the opponents thrown back. */
  | "combustion"
  | "breezeArmed"
  /** Over Tenzai; `count` the stolen roll. */
  | "breezeStolen"
  | "breezeResisted"
  /** The Alchemist's Great Inversion takes the board; `count` the rounds. */
  | "inversion"
  /** Over whoever stopped there: the tile acted the other way round (`outcome`, by `count`). */
  | "tileInverted"
  /** Her Condenser opened a graveyard; `count` the cards to pick. */
  | "graveyardOpened"
  | "magnumOpus"
  /** Unidade Alva's EMP; `count` the opponents blacked out. */
  | "emp"
  /** Her Memory Overload went off; `count` the cards burnt. */
  | "memoryOverload"
  /** Over whoever got her spyware; `count` the Corrupted Cards. */
  | "corrupted"
  /** Over the one locked; `count` the rounds. */
  | "firewall"
  /** Over the one thrown back; `count` the cards weighing on them. */
  | "dataCollapse"
  /** `count` the tiles she flies. */
  | "alvaThrust"
  | "apocalypse"
  /** Zarek's Void Apex; `count` the opponents swallowed. */
  | "voidApex"
  /** Over whoever rolled from inside the Void; `count` the roll Zarek took. */
  | "voidRollTaken"
  /** The Shadow Warden: `count` shadow traps set, rounds unseen, or opponents eclipsed. */
  | "specterPlanted"
  | "wardenFaded"
  /** Over the one robbed; `count` the energy. */
  | "pocketPicked"
  | "wardenRevealed"
  | "cloneRaised"
  | "cloneShattered"
  /** Over the one robbed; `ability` the face he took. */
  | "faceStolen"
  /** `ability` the stolen one, `count` 2 when fused. */
  | "stolenUsed"
  | "mirrorArmed"
  | "eclipse"
  /** Auric: `count` tiles flooded, opponents pulled, tiles ridden, energy paid, rounds or victims. */
  | "flooded"
  | "whirlpool"
  | "surfed"
  | "soaked"
  | "tideToll"
  | "currentReversed"
  | "tunnel"
  | "leviathan"
  | "deluge"
  /** The Flesh Scribe: `count` seals written, clauses written, clauses met, cards poisoned, or 1 for the true scroll. */
  | "sealsWritten"
  | "prophecyWritten"
  | "prophecyJudged"
  | "contractSigned"
  | "cardsPoisoned"
  | "scrollBroken"
  | "poisonBacklash"
  | "handSpasm"
  /** Bjorn: `count` crystals raised, tiles thrown, debt gained or paid. */
  | "doubleImpact"
  | "crystalsRaised"
  | "crystalShattered"
  | "moveDebt"
  | "debtPaid"
  /** Seraphiel: the Echo, the Pillar, the Judgment; the Fallen Angel's cards (`count` cards burnt or victims). */
  | "echoReady"
  | "echoed"
  | "pillarRaised"
  | "seraphJudgment"
  | "desecrated"
  | "ashAura"
  | "apocalypseFall"
  | "hellGate"
  /** The Crimson Enchantress: `count` rounds charmed, energy taken; `love` what was thrown and at whom. */
  | "charmed"
  | "charmFaded"
  | "loveRefused"
  | "loveShieldStruck"
  | "crimsonBall"
  | "waltz"
  | "heartBorrowed"
  /** Cards for a teammate: `count` the energy given (over whoever got it) or the roll bonus. */
  | "breathShared"
  | "battleCried"
  /** Hell's Debt: `count` wounds marked, then `debt` as each is paid. */
  | "soulMarked"
  | "soulPaid"
  /** Morwen's beasts, doll and shapes: `beast` tells what happened. */
  | "beast"
  /** The Necromancer's dead, plague and cards: `undead` tells what happened. */
  | "undead";

/** A tile effect or turn notice; without travel, `from` and `to` are the same tile. */
export interface TileEffectView {
  kind: TileEffectKind;
  playerId: PlayerId;
  from: TileId;
  to: TileId;
  curse?: { kind: TrapCurse; card: CardInstance | null; energyLost: number };
  coin?: { heads: boolean; gained: number };
  /** What the die had shown before the Marked Card turned it. */
  rigged?: number;
  roulette?: { colour: RouletteColour; won: boolean };
  bluff?: { penalty: "card" | "energy" | "tiles"; lost: number };
  /** `won`: the Jester's side gained it. */
  gambleEnergy?: { amount: number; won: boolean };
  /** The opponent's own card the Jester copied. */
  forged?: CardId;
  /** `fortune`: thrown for cards. */
  gamble?: { value: number; won: boolean; fortune?: boolean; allIn?: boolean };
  /** The ability or card turned away, by what, and the opponent it was aimed at. */
  blocked?: {
    ability?: AbilityId;
    cardId?: CardId;
    ward: AimWard | "away";
    targetName: string;
  };
  realm?: RealmKind;
  /** Tenzai's element. */
  element?: Element;
  /** What a tile turned into under the Alchemist's Inversion. */
  inverted?: InvertedOutcome;
  blessing?: {
    kind: Blessing;
    energyGained: number;
    charged?: boolean;
    turns?: number;
  };
  ward?: { kind: TrapWard; hidden: boolean };
  ability?: { id: AbilityId };
  /** Morwen's magic: the event told, and what its line needs. */
  beast?: {
    act: MorwenEvent["type"];
    beast?: BeastKind;
    form?: Wolf["form"];
    cub?: boolean;
    harm?: DollHarm;
    name?: string;
    otherName?: string;
    count?: number;
    /** What kept the wolf off. */
    ward?: AimWard;
    /** The wolf's round on this prey. */
    round?: number;
    tile?: TileId;
  };
  /** The Necromancer's magic: the event told, and what its line needs. */
  undead?: {
    act: NecromancerEvent["type"];
    otherName?: string;
    count?: number;
    /** The duel: theirs, then the skeleton's. */
    dice?: readonly [number, number];
    won?: boolean;
  };
  /** Tiles Cleansing Tide washed, tiles a trample knocked back, or Time Warp's rounds. */
  count?: number;
  crown?: Crown;
  time?: "halt" | "reverse";
  enchanted?: { owner: PlayerId; frozen: number };
  /** Struck by an opponent's card, not a tile: the camera turns to watch them sit down. */
  aimed?: boolean;
  /** Who the snow's energy went to (the fairy, or Zarek on snow he took). */
  drainedBy?: string;
  /** `owner` set the flame: Kage, or Zarek on one he took from her. */
  flames?: { energyLost: number; owner?: PlayerId };
  seal?: { kind: SealKind; owner: PlayerId; energyLost: number; energyGained: number };
  /** `kind` null: the Warden's apparitions were dispelled. */
  specter?: {
    kind: SpecterKind | null;
    owner: PlayerId;
    energyTaken: number;
    energyGained: number;
    chargeGained: number;
  };
  /** What the Void swallowed, opened, set down or took; `doubled` for a rift. */
  void?: { item: VoidItem | null; doubled?: boolean };
  /** The judge, what the one judged aimed, and at whom when not at her. */
  verdict?: { judgeName: string; defendedName?: string; cardId?: CardId; ability?: AbilityId };
  /** The Final Judgment: the Die of Justice and the distance it was multiplied by. */
  judgment?: { die: number; distance: number };
  /** The Blind Justice: how far she walks, against everyone else's `count`. */
  march?: { own: number };
  /** A wound of Hell's Debt paid, `spared` with nothing to pay it with; `left` still to come. */
  debt?: { wound: HellWound; energyLost: number; spared: boolean; left: number };
  /** Shared Breath: who gave it, and whether it won a lost turn back. */
  ally?: { from: string; freed: boolean };
  /** The Enchantress's: what was aimed at her, by or onto whom (`otherName`), and whether the Elixir broke a charm. */
  love?: {
    cardId?: CardId;
    ability?: AbilityId;
    otherName?: string;
    broken?: boolean;
    grand?: boolean;
    /** The Enchantress blowing a kiss at this tile's player (her Enchanted Kiss). */
    kisserId?: PlayerId;
    /** The charmed one whose energy her Borrowed Heart took. */
    donorId?: PlayerId;
  };
}
