import type { AbilityId } from "../abilities/ability";
import type { CardInstance } from "../core/state";

export type CardId =
  | "windStep"
  | "healingHerb"
  | "arcaneShield"
  | "ancientScroll"
  | "luckyCharm"
  | "berserkFury"
  | "oracleEye"
  | "arcaneBlast"
  | "blindingFlash"
  | "mysticGate"
  | "fateRune"
  | "ancestralAwakening"
  | "fateSwap"
  | "abyssCall"
  | "celestialLight"
  | "heavenlyAegis"
  | "ascension"
  // Hell's only gift, lying on a single tile of it.
  | "hellDebt"
  // Opened by levels in the Organizador (see unlockLevel).
  | "shootingStar"
  | "answeredPrayer"
  | "goldenHourglass"
  // For teammates: only in team matches.
  | "friendlyShove"
  | "sharedBreath"
  | "battleCry"
  // Themis's own (see characters/themis/cards.ts).
  | "blindJustice"
  | "confiscation"
  | "justiceMark"
  | "containmentDecree"
  | "finalJudgment"
  // Akane's own (see characters/akane/cards.ts).
  | "hotBlood"
  | "emberStep"
  | "scarletFever"
  | "pureFuel"
  | "scarletSupernova"
  // Zarek's own.
  | "voidHunger"
  | "hungryRift"
  | "voidEcho"
  | "riftCall"
  // Tenzai's own (see characters/tenzai/cards.ts).
  | "tectonicFortification"
  | "riptideLash"
  | "forcedTailwind"
  | "elementalExchange"
  | "elementalConvergence"
  // The Alchemist's own (see characters/alchemist/cards.ts).
  | "catalyticStep"
  | "polarityContamination"
  | "graveyardRaider"
  | "strictEquivalence"
  | "magnumOpus"
  | "malwareInjection"
  | "overloadThruster"
  | "firewallLock"
  | "dataCollapse"
  | "apocalypseProtocol"
  | "voidApex"
  // Kage Rubra's own (see characters/kage/cards.ts).
  | "bloodTear"
  | "scarletMirage"
  | "amaterasuBreeze"
  | "susanooSword"
  | "eternalEclipse"
  // The Crystal Fairy's own (see characters/fairy/cards.ts).
  | "frostBreath"
  | "slipperyTrack"
  | "crystalWings"
  | "glacialHarvest"
  | "absoluteZero"
  // The Shadow Warden's own (see characters/warden/cards.ts).
  | "silentStep"
  | "ghostTrap"
  | "hollowClone"
  | "hollowMirror"
  | "facelessEclipse"
  // Auric's own (see characters/auric/cards.ts).
  | "purifyingUndertow"
  | "reverseCurrent"
  | "currentTunnel"
  | "seaDragonDive"
  | "sunkenDeluge"
  // The Flesh Scribe's own (see characters/scribe/cards.ts), and the Sealed Scroll his contract slips into a hand.
  | "selfFlagellation"
  | "bloodAndAshSeals"
  | "tamperedClause"
  | "cursedHandSpasm"
  | "livingGrimoire"
  | "sealedScroll"
  // Bjorn's own (see characters/bjorn/cards.ts).
  | "scentOfBlood"
  | "doubleImpact"
  | "glacialPunch"
  | "avalanche"
  | "glacialHunt"
  // Seraphiel's own: the angel's (see characters/seraphiel/cards.ts), then the Fallen Angel's once he falls.
  | "swiftPrayer"
  | "graceFlight"
  | "firmamentPortal"
  | "holyPillar"
  | "seraphJudgment"
  | "darkRite"
  | "celestialDesecration"
  | "abyssRift"
  | "ashAura"
  | "apocalypseFall"
  // The Crimson Enchantress's own (see characters/enchantress/cards.ts).
  | "enchantedKiss"
  | "forcedWaltz"
  | "borrowedHeart"
  | "loveShield"
  | "grandBall"
  // The Crimson Jester's own (see characters/jester/cards.ts).
  | "coinToss"
  | "markedCard"
  | "bluff"
  | "roulette"
  | "allIn"
  // Morwen's own (see characters/morwen/cards.ts).
  | "whistle"
  | "preyScent"
  | "metamorphosis"
  | "brood"
  | "crimsonMoon"
  // The Necromancer's own (see characters/necromancer/cards.ts).
  | "plagueBreath"
  | "bodySwap"
  | "graveHands"
  | "boneColossus"
  | "nightOfTheDead";

export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary";

export const RARITY_LEVEL: Readonly<Record<Rarity, number>> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  epic: 4,
  legendary: 5,
};
export const MAX_RARITY_LEVEL = RARITY_LEVEL.legendary;

export interface CardDefinition {
  id: CardId;
  rarity: Rarity;
  /** Never in a deck, only found lying on a tile of heaven, or of hell for an `infernal` one. */
  relic: boolean;
  infernal?: boolean;
  /** The player's level from which their deck has a copy; without one everybody has it. */
  unlockLevel?: number;
  /** Needs an opponent as target; left out of solo decks. */
  targetsOpponent: boolean;
  /** Needs a die value (1–6) chosen when played. */
  needsValue: boolean;
  /** One "throw" and one "bonus" may wait for the roll together (a combo), never two of a kind. */
  dice: "throw" | "bonus" | null;
  /** Overrides RARITY_COST. */
  cost?: number;
  /** A character's own card: one copy in their deck only, playable only by whoever has this ability. */
  exclusive?: AbilityId;
  /** Other hand cards burnt on top of the energy to play it. */
  sacrifices?: number;
  /** Cards that must still be in hand once it is paid for: a stake to lose. */
  stake?: number;
  /** Aimed at an opponent without touching them: no ward, Mark of Justice or verdict comes into it. */
  spares?: boolean;
  /** Given to a teammate: only dealt in team matches. */
  targetsAlly?: boolean;
  /** Helps the whole team at once: only dealt in team matches. */
  needsAlly?: boolean;
  /** Finds its own opponent (no pick): left out of solo decks like those that target one. */
  needsOpponent?: boolean;
  /** Never dealt, drawn or conjured: only put in a hand by a rule (the Sealed Scroll). */
  token?: boolean;
  /** Asks for this many prophecy clauses (the Flesh Scribe's cards). */
  clauses?: number;
  /** Asks for this many heaven blessings (Seraph's Judgment). */
  blessingPicks?: number;
  /** Doesn't use up the turn's card (the Borrowed Heart pays for the next one). */
  free?: boolean;
  /** Asks where each charmed opponent dances to, up to this many tiles (the Grand Ball). */
  danceReach?: number;
  /** Asks for red or black (the Roulette). */
  picksColour?: boolean;
  /** Asks which of one's beasts acts (the Whistle). */
  picksBeast?: boolean;
  /** Asks which skeleton to wake up in (the Body Swap). */
  picksBody?: boolean;
  /** Asks which beast to turn into (the Metamorphosis). */
  picksForm?: boolean;
  /** Played face down: the others only see that a card was played (the Love Shield, the Bluff). */
  secret?: boolean;
}

const card = (
  id: CardId,
  rarity: Rarity,
  traits: Partial<Omit<CardDefinition, "id" | "rarity">> = {},
): CardDefinition => ({
  id,
  rarity,
  relic: false,
  targetsOpponent: false,
  needsValue: false,
  dice: null,
  ...traits,
});

export const CARD_CATALOG: Readonly<Record<CardId, CardDefinition>> = {
  windStep: card("windStep", "common"),
  healingHerb: card("healingHerb", "common"),
  luckyCharm: card("luckyCharm", "common", { dice: "bonus", cost: 2 }),
  arcaneShield: card("arcaneShield", "uncommon"),
  ancientScroll: card("ancientScroll", "uncommon"),
  oracleEye: card("oracleEye", "uncommon", { dice: "throw" }),
  arcaneBlast: card("arcaneBlast", "uncommon", { targetsOpponent: true }),
  berserkFury: card("berserkFury", "rare", { dice: "throw" }),
  blindingFlash: card("blindingFlash", "rare", { targetsOpponent: true }),
  mysticGate: card("mysticGate", "epic"),
  fateRune: card("fateRune", "epic", { needsValue: true, dice: "throw" }),
  ancestralAwakening: card("ancestralAwakening", "epic", { dice: "bonus" }),
  // Hell's Drag in a card: only on a board with hell, at someone out on the main path.
  abyssCall: card("abyssCall", "epic", { targetsOpponent: true }),
  // Swapping places can win a race outright: it takes a full bar of energy.
  fateSwap: card("fateSwap", "legendary", { targetsOpponent: true, cost: 10 }),
  // For teammates: only dealt when the match is played in teams.
  friendlyShove: card("friendlyShove", "uncommon", { targetsAlly: true }),
  sharedBreath: card("sharedBreath", "uncommon", { targetsAlly: true }),
  battleCry: card("battleCry", "rare", { needsAlly: true }),
  // Heaven's gifts are cheap to play: the hard part is reaching them.
  celestialLight: card("celestialLight", "legendary", { relic: true, cost: 0 }),
  heavenlyAegis: card("heavenlyAegis", "legendary", { relic: true, cost: 2 }),
  ascension: card("ascension", "legendary", { relic: true, cost: 2 }),
  hellDebt: card("hellDebt", "legendary", { relic: true, infernal: true, targetsOpponent: true, cost: 3 }),
  // Nobody has these until their level in the Organizador opens them.
  shootingStar: card("shootingStar", "epic", { unlockLevel: 7, needsOpponent: true, cost: 4 }),
  answeredPrayer: card("answeredPrayer", "epic", { unlockLevel: 12, cost: 4 }),
  goldenHourglass: card("goldenHourglass", "legendary", { unlockLevel: 15, cost: 2 }),

  blindJustice: card("blindJustice", "common", { exclusive: "silentVerdict" }),
  confiscation: card("confiscation", "uncommon", { exclusive: "silentVerdict", targetsOpponent: true }),
  justiceMark: card("justiceMark", "uncommon", { exclusive: "silentVerdict" }),
  containmentDecree: card("containmentDecree", "rare", { exclusive: "silentVerdict", cost: 3 }),
  // Her trump: a huge leap, paid with energy and another card.
  finalJudgment: card("finalJudgment", "epic", {
    exclusive: "silentVerdict",
    targetsOpponent: true,
    spares: true,
    cost: 5,
    sacrifices: 1,
  }),

  hotBlood: card("hotBlood", "common", { exclusive: "fireZone" }),
  emberStep: card("emberStep", "common", { exclusive: "fireZone" }),
  // Aimed at the leader on its own: Themis and wards still have their say (see scarletFever).
  scarletFever: card("scarletFever", "rare", { exclusive: "fireZone", needsOpponent: true }),
  pureFuel: card("pureFuel", "rare", { exclusive: "fireZone", cost: 3 }),
  // His trump: every fire on the board turned into a leap, paid with energy and another card.
  scarletSupernova: card("scarletSupernova", "epic", { exclusive: "fireZone", cost: 5, sacrifices: 1 }),

  voidHunger: card("voidHunger", "uncommon", { exclusive: "theVoid" }),
  hungryRift: card("hungryRift", "rare", { exclusive: "theVoid" }),
  voidEcho: card("voidEcho", "epic", { exclusive: "theVoid" }),
  riftCall: card("riftCall", "epic", { exclusive: "theVoid", targetsOpponent: true }),
  // His trump: every opponent not protected falls into the Void, their rolls walking him, and his harms come home.
  voidApex: card("voidApex", "epic", { exclusive: "theVoid", cost: 5, needsOpponent: true }),
  bloodTear: card("bloodTear", "uncommon", { exclusive: "ocularAwakening" }),
  scarletMirage: card("scarletMirage", "rare", { exclusive: "ocularAwakening", targetsOpponent: true }),
  amaterasuBreeze: card("amaterasuBreeze", "epic", { exclusive: "ocularAwakening" }),
  susanooSword: card("susanooSword", "epic", { exclusive: "ocularAwakening" }),
  // Her trump: a long Susanoo, fire ahead of everyone, and the two leaders walked into it.
  eternalEclipse: card("eternalEclipse", "epic", { exclusive: "ocularAwakening", cost: 5, needsOpponent: true }),
  frostBreath: card("frostBreath", "uncommon", { exclusive: "fairyBloom", cost: 1 }),
  slipperyTrack: card("slipperyTrack", "rare", { exclusive: "fairyBloom", targetsOpponent: true }),
  crystalWings: card("crystalWings", "epic", { exclusive: "fairyBloom" }),
  glacialHarvest: card("glacialHarvest", "epic", { exclusive: "fairyBloom", needsOpponent: true }),
  // Her trump: everyone frozen in place, and the winter pushed on (or the traps snowed over before it).
  absoluteZero: card("absoluteZero", "epic", { exclusive: "fairyBloom", cost: 5, needsOpponent: true }),
  silentStep: card("silentStep", "uncommon", { exclusive: "faceTheft", cost: 1 }),
  ghostTrap: card("ghostTrap", "rare", { exclusive: "faceTheft" }),
  hollowClone: card("hollowClone", "epic", { exclusive: "faceTheft" }),
  hollowMirror: card("hollowMirror", "epic", { exclusive: "faceTheft" }),
  // His trump: long unseen, everyone's ability emptied, cards and energy taken, an eclipse trap ahead of each.
  facelessEclipse: card("facelessEclipse", "epic", { exclusive: "faceTheft", cost: 5, needsOpponent: true }),
  purifyingUndertow: card("purifyingUndertow", "uncommon", { exclusive: "abyssalDominion", cost: 1 }),
  reverseCurrent: card("reverseCurrent", "rare", { exclusive: "abyssalDominion", cost: 3, needsOpponent: true }),
  currentTunnel: card("currentTunnel", "epic", { exclusive: "abyssalDominion" }),
  seaDragonDive: card("seaDragonDive", "epic", { exclusive: "abyssalDominion", needsOpponent: true }),
  // His trump: the board washed clean, everyone pulled into the water, the Sea Dragon leaping.
  sunkenDeluge: card("sunkenDeluge", "epic", { exclusive: "abyssalDominion", cost: 5, needsOpponent: true }),
  selfFlagellation: card("selfFlagellation", "uncommon", { exclusive: "poisonedContract", cost: 1 }),
  bloodAndAshSeals: card("bloodAndAshSeals", "rare", { exclusive: "poisonedContract", needsOpponent: true }),
  // Aimed, but only at a contract: no ward or verdict comes into writing on someone.
  tamperedClause: card("tamperedClause", "epic", {
    exclusive: "poisonedContract",
    targetsOpponent: true,
    spares: true,
    clauses: 2,
  }),
  cursedHandSpasm: card("cursedHandSpasm", "epic", { exclusive: "poisonedContract", targetsOpponent: true }),
  // His trump: every hand poisoned, a walk on the poison, full ink and a three-clause prophecy on the leader.
  livingGrimoire: card("livingGrimoire", "epic", {
    exclusive: "poisonedContract",
    cost: 5,
    needsOpponent: true,
    clauses: 3,
  }),
  sealedScroll: card("sealedScroll", "common", { token: true }),
  scentOfBlood: card("scentOfBlood", "uncommon", { exclusive: "untamed", cost: 1 }),
  doubleImpact: card("doubleImpact", "uncommon", { exclusive: "untamed" }),
  glacialPunch: card("glacialPunch", "epic", { exclusive: "untamed", cost: 4, needsOpponent: true }),
  avalanche: card("avalanche", "epic", { exclusive: "untamed" }),
  // His trump: Untamed, a charge that throws everyone near, crystals ahead of all, and a weight on their dice.
  glacialHunt: card("glacialHunt", "epic", { exclusive: "untamed", cost: 5, needsOpponent: true }),
  swiftPrayer: card("swiftPrayer", "uncommon", { exclusive: "seraphielBlessing", cost: 1 }),
  graceFlight: card("graceFlight", "uncommon", { exclusive: "seraphielBlessing" }),
  firmamentPortal: card("firmamentPortal", "rare", { exclusive: "seraphielBlessing", cost: 3 }),
  holyPillar: card("holyPillar", "epic", { exclusive: "seraphielBlessing", cost: 4 }),
  // His trump: two blessings of his choice given twice, every blessing on him doubled, a leap per opponent in heaven.
  seraphJudgment: card("seraphJudgment", "epic", { exclusive: "seraphielBlessing", cost: 5, blessingPicks: 2 }),
  darkRite: card("darkRite", "uncommon", { exclusive: "hellsDrag", cost: 1 }),
  celestialDesecration: card("celestialDesecration", "uncommon", { exclusive: "hellsDrag", targetsOpponent: true }),
  abyssRift: card("abyssRift", "rare", { exclusive: "hellsDrag", targetsOpponent: true, cost: 3 }),
  ashAura: card("ashAura", "epic", { exclusive: "hellsDrag", cost: 4 }),
  // The Fallen Angel's trump: everyone into hell and deeper, and hell gates in his wake.
  apocalypseFall: card("apocalypseFall", "epic", { exclusive: "hellsDrag", cost: 5, needsOpponent: true }),

  enchantedKiss: card("enchantedKiss", "rare", { exclusive: "crimsonBall", targetsOpponent: true }),
  forcedWaltz: card("forcedWaltz", "uncommon", { exclusive: "crimsonBall", needsOpponent: true }),
  borrowedHeart: card("borrowedHeart", "uncommon", {
    exclusive: "crimsonBall",
    needsOpponent: true,
    cost: 0,
    free: true,
  }),
  loveShield: card("loveShield", "rare", { exclusive: "crimsonBall", needsOpponent: true, secret: true }),
  // Her trump: every opponent charmed and danced, paid with energy and another card.
  grandBall: card("grandBall", "epic", {
    exclusive: "crimsonBall",
    needsOpponent: true,
    cost: 5,
    sacrifices: 1,
    danceReach: 10,
  }),

  coinToss: card("coinToss", "uncommon", { exclusive: "cardGamble", cost: 0 }),
  markedCard: card("markedCard", "rare", { exclusive: "cardGamble", cost: 4 }),
  bluff: card("bluff", "rare", { exclusive: "cardGamble", targetsOpponent: true, secret: true }),
  roulette: card("roulette", "rare", { exclusive: "cardGamble", needsOpponent: true, picksColour: true }),
  allIn: card("allIn", "epic", { exclusive: "cardGamble", cost: 5, sacrifices: 1, stake: 1, needsOpponent: true }),

  whistle: card("whistle", "uncommon", { exclusive: "beastCall", cost: 1, needsOpponent: true, picksBeast: true }),
  preyScent: card("preyScent", "rare", { exclusive: "beastCall", needsOpponent: true }),
  metamorphosis: card("metamorphosis", "rare", { exclusive: "beastCall", cost: 3, picksForm: true }),
  brood: card("brood", "epic", { exclusive: "beastCall", needsOpponent: true }),
  // Her trump: nothing reaches her, she picks her dice and her beasts take no food.
  crimsonMoon: card("crimsonMoon", "epic", { exclusive: "beastCall", cost: 5, sacrifices: 1 }),

  plagueBreath: card("plagueBreath", "common", { exclusive: "raiseDead", targetsOpponent: true }),
  bodySwap: card("bodySwap", "uncommon", { exclusive: "raiseDead", picksBody: true }),
  graveHands: card("graveHands", "epic", { exclusive: "raiseDead", needsOpponent: true }),
  boneColossus: card("boneColossus", "epic", { exclusive: "raiseDead" }),
  // His trump: the horde runs for three rounds, and he gets up in whichever of them is furthest along.
  nightOfTheDead: card("nightOfTheDead", "epic", { exclusive: "raiseDead", cost: 5, sacrifices: 1 }),

  tectonicFortification: card("tectonicFortification", "common", { exclusive: "fourElements" }),
  riptideLash: card("riptideLash", "common", { exclusive: "fourElements", cost: 2, needsOpponent: true }),
  forcedTailwind: card("forcedTailwind", "rare", { exclusive: "fourElements", targetsOpponent: true }),
  elementalExchange: card("elementalExchange", "rare", { exclusive: "fourElements", cost: 3 }),
  // His trump: all four elements at once, which wakes the Convergence.
  elementalConvergence: card("elementalConvergence", "epic", { exclusive: "fourElements", cost: 5 }),

  catalyticStep: card("catalyticStep", "common", { exclusive: "grandInversion" }),
  polarityContamination: card("polarityContamination", "common", {
    exclusive: "grandInversion",
    targetsOpponent: true,
    cost: 2,
  }),
  graveyardRaider: card("graveyardRaider", "rare", { exclusive: "grandInversion" }),
  strictEquivalence: card("strictEquivalence", "rare", { exclusive: "grandInversion", targetsOpponent: true, cost: 3 }),
  // Her trump: hands burnt, the best of each opponent's gone, three picks from any graveyard, a long Inversion.
  magnumOpus: card("magnumOpus", "epic", { exclusive: "grandInversion", cost: 5 }),
  malwareInjection: card("malwareInjection", "common", { exclusive: "empPulse", targetsOpponent: true }),
  overloadThruster: card("overloadThruster", "common", { exclusive: "empPulse", cost: 2 }),
  firewallLock: card("firewallLock", "rare", { exclusive: "empPulse", targetsOpponent: true, cost: 2 }),
  dataCollapse: card("dataCollapse", "epic", { exclusive: "empPulse", targetsOpponent: true }),
  // Her trump: spyware in every hand, the Overload set off, and a flight on what it burnt.
  apocalypseProtocol: card("apocalypseProtocol", "epic", { exclusive: "empPulse", cost: 5, needsOpponent: true }),
};

/** One kind per celestial tile. */
export const DIVINE_CARDS: readonly CardId[] = ["celestialLight", "heavenlyAegis", "ascension"];

const RARITY_COST: Readonly<Record<Rarity, number>> = {
  common: 1,
  uncommon: 2,
  rare: 2,
  epic: 3,
  legendary: 4,
};

export function rarityLevel(cardId: CardId): number {
  return RARITY_LEVEL[CARD_CATALOG[cardId].rarity];
}

export function cardCost(cardId: CardId): number {
  const definition = CARD_CATALOG[cardId];
  return definition.cost ?? RARITY_COST[definition.rarity];
}

/** This copy's cost: a prophecy's stars added (or taken off), never below zero. */
export function instanceCost(card: Pick<CardInstance, "cardId" | "surcharge">): number {
  return Math.max(0, cardCost(card.cardId) + (card.surcharge ?? 0));
}

/** Only of use with a teammate around. */
export function helpsAllies(definition: CardDefinition): boolean {
  return definition.targetsAlly === true || definition.needsAlly === true;
}

/** The cards that `level` has opened; null (no Organizador linked) opens them all. */
export function unlockedCards(level: number | null): CardId[] {
  return Object.values(CARD_CATALOG)
    .filter(({ unlockLevel }) => unlockLevel !== undefined && (level === null || unlockLevel <= level))
    .map(({ id }) => id);
}

/** Relics included, those opened by level left out, characters' own cards and those for teammates left out; opponent-targeting cards only `withOpponents`. */
export function cardsOfLevel(level: number, { withOpponents }: { withOpponents: boolean }): CardId[] {
  return Object.values(CARD_CATALOG)
    .filter(
      (definition) =>
        RARITY_LEVEL[definition.rarity] === level &&
        !definition.exclusive &&
        !definition.token &&
        definition.unlockLevel === undefined &&
        !definition.infernal &&
        !helpsAllies(definition) &&
        (withOpponents || !definition.targetsOpponent),
    )
    .map((definition) => definition.id);
}
