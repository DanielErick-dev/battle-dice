import { describe, expect, it } from "vitest";
import { CLASSIC_BOARD } from "@/game/domain/board/presets";
import { createGame } from "@/game/domain/core/engine";
import type { GameEvent } from "@/game/domain/core/events";
import { battleLogLine } from ".";

const { players } = createGame(
  CLASSIC_BOARD,
  [
    { id: "p1", name: "Morwen" },
    { id: "p2", name: "Bjorn" },
    { id: "p3", name: "Zarek" },
  ],
  { seed: 1 },
);

type Fields = Readonly<Record<string, unknown>>;

const card = { uid: "c1", cardId: "windStep" };
const fused = { uid: "c2", cardId: "windStep", fused: true };
const none = [{}];

/** Every event, with one entry per branch its line can take; a missing event is a compile error. */
const CASES: Readonly<Record<GameEvent["type"], readonly Fields[]>> = {
  diceRolled: [
    { value: 4, dice: [4] },
    { value: 9, dice: [4, 5] },
    { value: 5, dice: [4, 5], best: true },
    { value: 6, dice: [4], bonus: 2 },
    { value: 12, dice: [4], multiplier: 3 },
    { value: 4, dice: [4], multiplier: 1 },
    { value: 2, dice: [4], halved: true },
    { value: 4, dice: [4], reversed: true },
  ],
  breathShared: [
    { targetId: "p2", energy: 3, freed: true },
    { targetId: "p2", energy: 0, freed: false },
  ],
  battleCried: [{ targetIds: ["p1", "p2"], bonus: 3 }],
  portalEntered: none,
  realmEntered: [{ realm: "celestial" }, { realm: "infernal" }],
  blessingReceived: ["energy", "charge", "shield", "wings", "halo", "inspiration", "spring"].map((blessing) => ({
    blessing,
  })),
  trapTriggered: [{ to: 3 }],
  advanceTriggered: [{ to: 9 }],
  trapCursed: [
    { curse: "discard", card },
    { curse: "discard", card: fused },
    { curse: "discard", card: null },
    { curse: "drain", energyLost: 2 },
  ],
  extraTurnGranted: none,
  skipTurnGained: [{}, { turns: 1 }, { turns: 2 }],
  turnSkipped: none,
  snowDrained: [{ energy: 1, owner: "p2" }],
  trapBlocked: ["shield", "ability", "halo", "untamed", "susanoo", "fallen", "moon"].map((ward) => ({ ward })),
  trapWeeded: [{ hidden: true }, { hidden: false, tile: 7 }],
  trapDestroyed: [{ hidden: true }, { hidden: false, tile: 7 }],
  arrowsLoosed: [
    { targets: [1], pinned: [] },
    { targets: [1, 2], pinned: [] },
    { targets: [], pinned: [3] },
    { targets: [], pinned: [3, 4] },
  ],
  gambleRolled: [
    { fortune: true, value: 5, won: true },
    { fortune: false, value: 1, won: false },
  ],
  cardsStolen: [
    { cards: [card], from: "p2" },
    { cards: [card, card], from: "p2" },
    { cards: [], from: "p2" },
  ],
  luckRigged: [{}],
  bluffPlanted: [{ targetId: "p2" }],
  bluffCalled: [
    { by: "p2", cardId: "windStep", penalty: "card", lost: 0 },
    { by: "p2", cardId: "windStep", penalty: "energy", lost: 2 },
    { by: "p2", cardId: "windStep", penalty: "tiles", lost: 0 },
  ],
  rouletteSpun: [
    { colour: "red", won: true },
    { colour: "black", won: false },
  ],
  coinTossed: [
    { heads: true, gained: 3 },
    { heads: false, gained: 0 },
  ],
  gambleEnergy: [
    { from: "p2", to: "p1", lost: 2, gained: 1 },
    { from: "p1", to: null, lost: 2, gained: 0 },
    { from: null, to: "p1", lost: 0, gained: 3 },
  ],
  cardForged: [{ from: "p2", original: "blindJustice" }],
  spectersSummoned: [
    { kind: "shadow", tiles: [1] },
    { kind: "eclipse", tiles: [1, 2] },
  ],
  specterStruck: [
    { kind: "eclipse", owner: "p2", energyTaken: 0 },
    { kind: "shadow", owner: "p2", energyTaken: 2 },
  ],
  wardenFaded: [
    { rounds: 2, passive: true },
    { rounds: 0, passive: false, clone: 4 },
  ],
  pocketPicked: [{ by: "p2", energy: 2 }],
  wardenRevealed: [{ tile: 4 }],
  faceStolen: [{ targetId: "p2", ability: "untamed" }],
  stolenUsed: [
    { ability: "untamed", fused: false, mirrored: false },
    { ability: "untamed", fused: true, mirrored: true },
  ],
  mirrorArmed: none,
  eclipseFell: [{ victims: ["p2", "p3"] }],
  cloneWalked: none,
  cloneShattered: [
    { by: "p2", tile: 4 },
    { by: "p1", tile: 4 },
  ],
  tilesFlooded: [
    { tiles: [1, 2], cleansed: [] },
    { tiles: [1], cleansed: [1] },
  ],
  whirlpoolPulled: [{ tile: 3, pulled: ["p2"] }],
  tideSurfed: [{ path: [1, 2, 3] }],
  playerSoaked: [{ owner: "p2", tile: 3 }],
  tideToll: [{ from: "p2", energy: 1, charge: 1 }],
  currentReversed: [{ rounds: 3 }],
  tunnelDived: [{ from: 3, to: 9 }],
  leviathanLeapt: [{ victims: ["p2"], tiles: [] }],
  delugeCleansed: [{ tiles: [1, 2] }],
  sealsWritten: [{ tiles: [1] }, { tiles: [1, 2] }],
  sealBroken: ["flesh", "ash"].map((kind) => ({ kind, owner: "p2" })),
  inkGained: [{ ink: 2 }],
  prophecyWritten: [{ targetId: "p2", clauses: 2 }],
  prophecyJudged: [
    { owner: "p2", hits: 0, clauses: ["hidden", "hidden"], met: [] },
    { owner: "p2", hits: 2, clauses: ["cleanGround", "hasty"], met: ["cleanGround", "hasty"] },
  ],
  contractSigned: [{ targetId: "p2" }],
  cardsPoisoned: [
    { owner: "p2", count: 1 },
    { owner: "p2", count: 2 },
  ],
  scrollBroken: [
    { owner: "p2", genuine: true },
    { owner: "p2", genuine: false },
  ],
  poisonBacklash: [{ cardId: "windStep" }],
  handSpasm: [{ targetId: "p2", cardId: "windStep" }],
  doubleImpactReady: none,
  echoReady: none,
  echoed: [{ blessing: "wings" }, { cardId: "ascension" }],
  pillarRaised: none,
  judgmentBlessed: [{ blessings: ["wings", "halo"] }],
  heavenDesecrated: [{ targetId: "p2", count: 2 }],
  ashAura: [{ victims: ["p2"] }],
  apocalypseFallen: [{ victims: ["p2", "p3"] }],
  hellGateOpened: [{ tile: 7 }],
  crystalsRaised: [{ tiles: [1, 2] }],
  crystalShattered: [{ owner: "p2", tile: 4, path: [3, 2, 1] }],
  crystalsMelted: [{ owner: "p1", tiles: [1] }],
  moveDebtGained: [{ by: "p2", debt: 10 }],
  moveDebtPaid: [
    { absorbed: 4, left: 6 },
    { absorbed: 6, left: 0 },
  ],
  tilesEnchanted: [{ tiles: [1] }, { tiles: [1, 2] }],
  enchantmentStirred: [
    { owner: "p1", frozen: 0 },
    { owner: "p2", frozen: 1 },
    { owner: "p2", frozen: 2 },
  ],
  winterBegan: none,
  tilesFrozen: [{ tiles: [1] }, { tiles: [1, 2] }],
  absoluteZero: [
    { frozen: ["p2"], rounds: 2 },
    { frozen: ["p2", "p3"], rounds: 2 },
  ],
  flamesLit: [{ tiles: [1] }, { tiles: [1, 2] }],
  flamesRenewed: [
    { tiles: [1], turns: 5, burns: 2 },
    { tiles: [1, 2], turns: 5, burns: 2 },
  ],
  flamesScorched: [
    { owner: "p2", energyLost: 0 },
    { owner: "p2", energyLost: 2 },
  ],
  armourRaised: [{ turns: 1 }, { turns: 2 }],
  armourHeld: none,
  cardsResurrected: [{ cards: [card] }, { cards: [card, card] }],
  hiddenTrapSprung: none,
  soulMarked: [
    { by: "p2", wounds: ["card"] },
    { by: "p2", wounds: ["card", "turn"] },
  ],
  soulPaid: [
    { wound: "card", energyLost: 0, spared: false, left: 2 },
    { wound: "energy", energyLost: 2, spared: false, left: 1 },
    { wound: "turn", energyLost: 0, spared: false, left: 0 },
    { wound: "energy", energyLost: 0, spared: true, left: 1 },
  ],
  abilityReady: [{ ability: "silentVerdict" }, { ability: "beastCall" }],
  abilityUsed: [{ ability: "beastCall" }],
  abilityBlocked: ["untamed", "susanoo", "armour", "aegis", "moon", "swallowed", "away"].map((ward) => ({
    ability: "beastCall",
    targetId: "p2",
    ward,
  })),
  cardBlocked: [{ cardId: "windStep", targetId: "p2", ward: "aegis" }],
  seraphielFell: none,
  crownGained: [{ crown: "infernal" }, { crown: "seraphic" }],
  heavenBarred: [{ rounds: 1 }, { rounds: 2 }],
  hellDragged: [{ targetId: "p2" }],
  timeBent: [
    { power: "halt", targetId: "p2", rounds: 2 },
    { power: "reverse", targetId: "p2", rounds: 1 },
  ],
  untamedUnleashed: [{ turns: 2 }],
  playerTrampled: [
    { by: "p2", path: [1] },
    { by: "p2", path: [1, 2], burning: true },
  ],
  scarletLit: [
    { tiles: [1], melted: [] },
    { tiles: [1, 2], melted: [1] },
    { tiles: [1, 2], melted: [1, 2] },
  ],
  playerIgnited: [
    { by: "p2", rounds: 1 },
    { by: "p2", rounds: 2 },
  ],
  fireQuenched: [
    { by: "p2", playerIds: ["p1"] },
    { by: "p2", playerIds: ["p1", "p3"] },
  ],
  innerFlameKindled: [{ flames: 2 }],
  impetusUnleashed: [{ rolls: 1 }, { rolls: 2 }],
  emberSlid: none,
  hotBloodBurst: [
    { targetIds: [], tiles: 2 },
    { targetIds: ["p2"], tiles: 1 },
    { targetIds: ["p2", "p3"], tiles: 2 },
  ],
  fuelPoured: [{ rolls: 2 }],
  fireFed: [
    { energy: 0, by: "p2" },
    { energy: 1, by: "p2" },
  ],
  emberStepReady: none,
  supernova: [{ fires: 3, burning: 1, tiles: 5 }],
  elementBent: [{ element: "earth" }, { element: "fire", doubled: true }],
  elementAttuned: [{ element: "water", elements: ["earth", "water"] }],
  convergenceAwakened: [{ turns: 2, bonus: 3 }],
  wallRaised: [{ tile: 12, hp: 8 }],
  wallStrengthened: [{ tile: 12, hp: 16 }],
  wallHit: [{ tile: 12, damage: 5, hp: 3 }],
  wallCrumbled: [{ owner: "p1", tile: 12 }],
  tetherBound: [{ targetId: "p2", turns: 3 }],
  tetherPulled: [{ targetId: "p2", path: [4, 5] }],
  tetherSnapped: [{ targetId: "p2" }],
  tetherSwapped: [{ targetId: "p2", from: 3, to: 9 }],
  combustionReady: [{ multiplier: 2 }],
  combustionExploded: [
    { tile: 9, pushed: ["p2"] },
    { tile: 9, pushed: [] },
  ],
  breezeArmed: [{ doubled: false }],
  breezeStolen: [{ victimId: "p2", value: 6, path: [2, 3] }],
  breezeResisted: [{ victimId: "p2" }],
  breezeFaded: none,
  voidSwallowed: [{ item: { kind: "skipTurn" } }],
  riftOpened: none,
  voidCast: [{ item: { kind: "flame" }, tile: 7 }],
  voidSeized: [{ item: { kind: "snow" }, tile: 7 }],
  voidEchoed: [{ item: { kind: "curse", curse: "drain" } }],
  susanooRepelled: [{ by: "p2" }],
  inversionStarted: [{ turns: 2 }],
  inversionEnded: [{}],
  tileInverted: [
    { tile: 14, outcome: "advance", amount: 4 },
    { tile: 26, outcome: "loseTurn", amount: 1 },
  ],
  condenserFed: none,
  graveyardOpened: [
    { picks: 1, own: true },
    { picks: 3, own: false },
  ],
  graveyardRaided: [{ cards: [{ from: "p2", card }] }],
  magnumOpus: [{ burnt: [card], taken: [{ from: "p2", card: fused }] }],
  empPulsed: [{ victims: ["p2"] }],
  memoryOverload: [{ burnt: [{ playerId: "p2", cards: [card] }] }, { burnt: [] }],
  corruptedInjected: [{ targetId: "p2", count: 2 }],
  corruptedPurged: [{ card }],
  brownoutSapped: [{ from: 6, to: 3 }],
  firewallLocked: [{ targetId: "p2", turns: 2 }],
  dataCollapsed: [{ targetId: "p2", weight: 8 }],
  alvaThrust: [{ tiles: 10 }],
  apocalypseProtocol: [{}],
  voidApex: [{ victims: ["p2"] }, { victims: [] }],
  voidRollTaken: [{ victimId: "p2", value: 5, path: [3, 4] }],
  voidReleased: [{}],
  cardsFused: [{ card }],
  cardPlayed: [{ card }, { card: fused, targetId: "p2" }],
  cardDiscarded: [{ card }, { card: fused }],
  playerPushed: [
    { by: "p1", path: [1] },
    { by: "p2", path: [1, 2] },
  ],
  cardTeleported: [{ to: 9 }, { to: 9, path: [8, 9] }],
  playerWon: none,
  turnChanged: none,
  charmed: [{ by: "p2", rounds: 3, gained: 2, cause: "near" }],
  charmFaded: [{ by: "p2" }, { by: "p2", broken: true }],
  charmFed: [{ from: "p2", charge: 1 }],
  loveRefused: [
    { targetId: "p2", energyGained: 2, cardId: "arcaneBlast" },
    { targetId: "p2", energyGained: 2, ability: "hellsDrag" },
  ],
  loveShieldSet: none,
  loveShieldStruck: [{ attackerId: "p2", redirectedTo: "p3", cardId: "arcaneBlast" }],
  crimsonBallDanced: [
    {
      dance: [
        { targetId: "p2", steps: 3 },
        { targetId: "p3", steps: -1 },
        { targetId: "p1", steps: 0 },
      ],
    },
    { dance: [], grand: true },
  ],
  crimsonBallEnded: none,
  waltzForced: [{ first: "p2", second: "p3" }],
  heartBorrowed: [{ from: "p2", energy: 3 }],
  verdictPassed: [
    { attackerId: "p2", defendedId: "p3" },
    { attackerId: "p2", defendedId: null },
  ],
  justiceMarked: [
    { by: "p2", marks: 0 },
    { by: "p2", marks: 1 },
    { by: "p2", marks: 2 },
  ],
  turnTimedOut: none,
  playerGaveUp: none,
  justiceMarched: [{ own: 1, tiles: 2 }],
  justiceMarchEnded: none,
  decreeIssued: [{ rolls: 2, cap: 3 }],
  finalJudgment: [{ distance: 4, targetId: "p2", die: 2, tiles: 8 }],
  wolfSummoned: [
    { form: "grown", preyId: "p2" },
    { form: "cub", preyId: null },
  ],
  wolfTurned: [{ owner: "p1", preyId: "p2" }, { preyId: null }],
  wolfBit: [{ by: "p2", path: [4, 3], round: 1 }],
  wolfRepelled: [{ by: "p2", ward: "aegis" }],
  wolfSated: [{ owner: "p2" }],
  beastFed: [
    { beast: "wolf", energy: 4 },
    { beast: "frog", energy: 3 },
  ],
  spiderSummoned: [{ targetIds: ["p2"] }, { targetIds: ["p1", "p2"] }],
  spiderlingTied: [{ targetId: "p2" }],
  spiderlingLeft: [{ owner: "p1", targetId: "p2" }],
  webTugged: [{ by: "p2", owner: "p1", path: [3] }],
  webYanked: [{ owner: "p1", tiles: 5 }],
  frogsSummoned: [
    { frogs: [{ tile: 20, cub: false }] },
    {
      frogs: [
        { tile: 20, cub: false },
        { tile: 40, cub: false },
      ],
    },
    { frogs: [{ tile: 40, cub: true }] },
  ],
  frogSwallowed: [
    { owner: "p2", tile: 20 },
    { owner: "p2", tile: 20, path: [19, 20] },
  ],
  frogSpat: [{ owner: "p2", path: [19, 18] }],
  beastLeft: [
    { owner: "p1", beast: "frog" },
    { owner: "p1", beast: "spider", snapped: true },
  ],
  omenAsked: none,
  dollStruck: [{ targetId: "p2", harm: "trap" }],
  dollFailed: [{ targetId: "p2", harm: "curse" }],
  dollReturned: none,
  portalBarred: [{ beast: "wolf" }, { beast: "spider" }],
  beastWhistled: [{ beast: "wolf" }],
  morwenShifted: [{ form: "wolf" }],
  morwenLeapt: [{ to: 40 }],
  morwenClung: [{ targetId: "p2" }],
  morwenTowed: [{ targetId: "p2", path: [4, 5] }],
  clingEnded: none,
  crimsonMoonRose: [{ rounds: 2 }],
  crimsonMoonSet: none,
  energySacrificed: [{ energy: 2 }],
  cardGiven: [{ energy: 1 }],
  playerMoved: none,
  cardDrawn: none,
  deckReshuffled: none,
  discardRequired: none,
  wardOffered: none,
  graceOffered: none,
  voidFed: none,
  winterSpread: none,
  flamesFaded: none,
  scarletFaded: none,
  trapUnpinned: none,
  gameRestarted: none,
};

describe("battle log lines, one per branch", () => {
  describe.each(Object.entries(CASES))("%s", (type, details) => {
    it.each(details.map((detail, index) => [index, detail] as const))("case %i", (_, detail) => {
      const event = { type, playerId: "p1", ...detail } as unknown as GameEvent;
      expect(battleLogLine(event, players)).toMatchSnapshot();
    });
  });

  it("marks an unknown player", () => {
    const event = { type: "turnSkipped", playerId: "nobody" } as GameEvent;
    expect(battleLogLine(event, players)).toMatchSnapshot();
  });
});
