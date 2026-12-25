import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { TileEffectKind, TileEffectView } from "../../model/matchView";
import { EffectBanner } from "./EffectBanner";

type Details = Partial<Omit<TileEffectView, "kind">>;

const owner = { owner: "p1", energyLost: 2, energyGained: 3 };
const specter = { owner: "p1", energyTaken: 2, energyGained: 1, chargeGained: 1 };
const swallowed = { void: { item: { kind: "skipTurn" as const } } };

/** Every kind, with one entry per branch its copy can take. */
const CASES: Readonly<Record<TileEffectKind, readonly Details[]>> = {
  portal: [{}],
  trap: [{}],
  hiddenTrap: [{}],
  advance: [{}],
  extraTurn: [{}],
  skipTurn: [{}],
  turnSkipped: [{}],
  voidSwallowed: [swallowed, {}],
  riftOpened: [{ void: { item: null, doubled: true } }, { void: { item: null } }],
  voidCast: [swallowed],
  voidSeized: [swallowed],
  voidEchoed: [swallowed],
  snowDrained: [{ count: 2, drainedBy: "Fada" }, { drainedBy: "Fada" }],
  trapBlocked: [
    { ward: { kind: "shield", hidden: false } },
    { ward: { kind: "shield", hidden: true } },
    { ward: { kind: "ability", hidden: false } },
    { ward: { kind: "ability", hidden: true } },
    { ward: { kind: "halo", hidden: false } },
    { ward: { kind: "untamed", hidden: false } },
    { ward: { kind: "susanoo", hidden: false } },
    { ward: { kind: "fallen", hidden: false } },
    {},
  ],
  trapCurse: [
    {},
    { curse: { kind: "discard", card: { uid: "c1", cardId: "windStep" }, energyLost: 0 } },
    { curse: { kind: "discard", card: null, energyLost: 0 } },
    { curse: { kind: "drain", card: null, energyLost: 2 } },
    { curse: { kind: "drain", card: null, energyLost: 0 } },
  ],
  realmEnter: [{ realm: "celestial" }, { realm: "infernal" }, {}],
  blessing: [
    {},
    { blessing: { kind: "shield", energyGained: 0 } },
    { blessing: { kind: "charge", energyGained: 0, charged: true } },
    { blessing: { kind: "charge", energyGained: 0, charged: false } },
    { blessing: { kind: "wings", energyGained: 0 } },
    { blessing: { kind: "halo", energyGained: 0, turns: 5 } },
    { blessing: { kind: "inspiration", energyGained: 0 } },
    { blessing: { kind: "spring", energyGained: 0 } },
    { blessing: { kind: "energy", energyGained: 2 } },
    { blessing: { kind: "energy", energyGained: 0 } },
  ],
  teleport: [{}],
  abilityReady: [{ ability: { id: "levitation" } }, {}],
  abilityUsed: [{ ability: { id: "levitation" } }, {}],
  levitated: [{}],
  gamble: [
    { gamble: { value: 1, won: true, fortune: true } },
    { gamble: { value: 2, won: true, fortune: true } },
    { gamble: { value: 6, won: true } },
    { gamble: { value: 4, won: true } },
    { gamble: { value: 1, won: false } },
    {},
  ],
  luckRigged: [{}, { rigged: 2 }],
  rouletteSpin: [{ roulette: { colour: "red", won: true } }],
  rouletteLanded: [{ roulette: { colour: "red", won: true } }, { roulette: { colour: "red", won: false } }],
  bluffCalled: [
    { bluff: { penalty: "card", lost: 0 } },
    { bluff: { penalty: "energy", lost: 3 } },
    { bluff: { penalty: "tiles", lost: 0 } },
  ],
  coinToss: [{ coin: { heads: true, gained: 3 } }, { coin: { heads: false, gained: 0 } }],
  coinLanded: [{ coin: { heads: true, gained: 3 } }, { coin: { heads: false, gained: 0 } }],
  gambleEnergy: [{ gambleEnergy: { amount: 3, won: true } }, { gambleEnergy: { amount: 2, won: false } }],
  forged: [{ forged: "blindJustice" }, {}],
  seal: [{ seal: { kind: "flesh", ...owner, owner: "p2" } }, { seal: { kind: "ash", ...owner, owner: "p2" } }],
  enchanted: [{ enchanted: { owner: "p1", frozen: 0 } }, { enchanted: { owner: "p2", frozen: 2 } }, {}],
  flames: [{ flames: { energyLost: 2 } }, {}],
  winter: [{}],
  armour: [{}],
  cleansed: [{ count: 4 }, {}],
  trampled: [{ count: 3 }, {}],
  repelled: [{}, { from: 7, to: 3 }, { from: 3, to: 7 }],
  timeBent: [
    { time: "halt", count: 2 },
    { time: "reverse", count: 2 },
  ],
  specter: [
    { specter: { kind: "shadow", ...specter, owner: "p2" } },
    { specter: { kind: "eclipse", ...specter, owner: "p2" } },
  ],
  fallen: [{}],
  crown: [{ crown: "infernal" }, { crown: "seraphic" }],
  heavenBarred: [{}],
  dragged: [{}],
  abilityBlocked: [
    { blocked: { ability: "levitation", ward: "untamed", targetName: "Ana" } },
    { blocked: { cardId: "windStep", ward: "susanoo", targetName: "Ana" } },
    { blocked: { ward: "armour", targetName: "Ana" } },
    { blocked: { ward: "aegis", targetName: "Ana" } },
    { blocked: { ward: "away", targetName: "Ana" } },
    {},
  ],
  verdict: [
    { verdict: { judgeName: "Têmis", defendedName: "Ana", cardId: "windStep" } },
    { verdict: { judgeName: "Têmis", ability: "levitation" } },
    { verdict: { judgeName: "Têmis" } },
    {},
  ],
  marked: [{ count: 0 }, { count: 1 }, { count: 2 }, {}],
  charmed: [{ count: 2, love: { otherName: "Encantadora" } }, { count: 1 }],
  charmFaded: [{ love: { broken: true } }, {}],
  loveRefused: [{ count: 2, love: { cardId: "arcaneBlast" } }, { count: 2, love: { ability: "hellsDrag" } }, {}],
  loveShieldStruck: [{ love: { otherName: "Bjorn" } }, {}],
  crimsonBall: [{ count: 2 }, { count: 1, love: { grand: true } }],
  waltz: [{ love: { otherName: "Bjorn" } }, {}],
  heartBorrowed: [{ count: 3, love: { otherName: "Bjorn" } }, {}],
  soulMarked: [{ count: 1 }, { count: 4 }],
  soulPaid: [
    { debt: { wound: "card", energyLost: 0, spared: false, left: 2 } },
    { debt: { wound: "energy", energyLost: 2, spared: false, left: 1 } },
    { debt: { wound: "turn", energyLost: 0, spared: false, left: 0 } },
    { debt: { wound: "card", energyLost: 0, spared: true, left: 1 } },
    {},
  ],
  breathShared: [
    { count: 3, ally: { from: "Bjorn", freed: true } },
    { count: 0, ally: { from: "Bjorn", freed: true } },
    { count: 0, ally: { from: "Bjorn", freed: false } },
    {},
  ],
  battleCried: [{ count: 3 }, {}],
  marched: [{ count: 3 }, {}],
  decree: [{ count: 3 }, {}],
  judgment: [{ count: 4, judgment: { die: 2, distance: 2 } }, {}],
  timedOut: [{}],
  gaveUp: [{}],
  scarletLit: [{ count: 3 }, {}],
  ignited: [{ count: 3 }, {}],
  quenched: [{ count: 2 }, { count: 1 }, {}],
  kindled: [{ count: 3 }, { count: 1 }, {}],
  impetus: [{ count: 2 }, {}],
  emberSlid: [{}],
  hotBlood: [{ count: 2 }, {}],
  fuel: [{ count: 2 }, {}],
  emberStep: [{}],
  supernova: [{ count: 5 }, {}],
  weeded: [{}],
  burntRoll: [{ count: 2 }, { count: 0 }],
  fireFed: [{ count: 1 }, { count: 0 }],
  elementBent: [{ element: "earth" }, { element: "water" }, { element: "fire" }, { element: "wind" }],
  attuned: [{ element: "fire", count: 2 }],
  convergence: [{ count: 2 }],
  wallRaised: [{ count: 8 }],
  wallStrengthened: [{ count: 16 }],
  wallHit: [{ count: 3 }, { count: 0 }],
  wallCrumbled: [{}],
  tetherBound: [{ count: 3 }],
  tetherPulled: [{ count: 2 }],
  tetherSwapped: [{}],
  combustionReady: [{ count: 2 }],
  combustion: [{ count: 2 }, { count: 1 }, { count: 0 }],
  breezeArmed: [{}],
  breezeStolen: [{ count: 6 }],
  breezeResisted: [{}],
  inversion: [{ count: 2 }],
  tileInverted: [{ inverted: "advance", count: 4 }, { inverted: "extraTurns", count: 1 }, { inverted: "resisted" }],
  graveyardOpened: [{ count: 1 }, { count: 3 }],
  magnumOpus: [{ count: 2 }],
  emp: [{ count: 3 }],
  memoryOverload: [{ count: 5 }, { count: 0 }],
  corrupted: [{ count: 2 }],
  firewall: [{ count: 2 }],
  dataCollapse: [{ count: 8 }],
  alvaThrust: [{ count: 10 }],
  apocalypse: [{}],
  voidApex: [{ count: 2 }, { count: 0 }],
  voidRollTaken: [{ count: 5 }],
  specterPlanted: [{ count: 2 }],
  wardenFaded: [{ count: 1 }, { count: 2 }],
  wardenRevealed: [{}],
  cloneRaised: [{}],
  cloneShattered: [{}],
  faceStolen: [{ ability: { id: "untamed" } }],
  stolenUsed: [
    { ability: { id: "untamed" }, count: 1 },
    { ability: { id: "untamed" }, count: 2 },
  ],
  mirrorArmed: [{}],
  eclipse: [{ count: 2 }],
  flooded: [{ count: 1 }, { count: 5 }],
  whirlpool: [{ count: 1 }, { count: 2 }],
  surfed: [{ count: 3 }],
  soaked: [{}],
  tideToll: [{ count: 1 }],
  currentReversed: [{ count: 3 }],
  tunnel: [{}],
  leviathan: [{ count: 2 }],
  deluge: [{ count: 4 }],
  sealsWritten: [{ count: 2 }],
  prophecyWritten: [{ count: 2 }],
  prophecyJudged: [{ count: 0 }, { count: 1 }, { count: 2 }],
  contractSigned: [{}],
  cardsPoisoned: [{ count: 1 }, { count: 2 }],
  scrollBroken: [{ count: 1 }, { count: 0 }],
  poisonBacklash: [{}],
  handSpasm: [{}],
  doubleImpact: [{}],
  crystalsRaised: [{ count: 10 }],
  crystalShattered: [{ count: 10 }],
  moveDebt: [{ count: 10 }],
  debtPaid: [{ count: 4 }],
  echoReady: [{}],
  echoed: [{}],
  pillarRaised: [{}],
  seraphJudgment: [{}],
  desecrated: [{ count: 2 }],
  ashAura: [{ count: 2 }],
  apocalypseFall: [{ count: 3 }],
  hellGate: [{}],
};

const nameOf = (id: string) => (id === "p1" ? "Bruxa" : null);

function bannerOf(effect: TileEffectView | null, winnerName: string | null = null): string {
  return renderToStaticMarkup(createElement(EffectBanner, { effect, winnerName, nameOf }));
}

describe("EffectBanner", () => {
  it("shows nothing without an effect", () => {
    expect(bannerOf(null)).toBe("");
  });

  it("shows the winner over any effect", () => {
    expect(bannerOf({ kind: "trap", playerId: "p1", from: 1, to: 2 }, "Bruxa")).toMatchSnapshot();
  });

  it("falls back to an empty name for an unknown player", () => {
    expect(bannerOf({ kind: "extraTurn", playerId: "nobody", from: 1, to: 1 })).toMatchSnapshot();
  });

  describe.each(Object.entries(CASES))("%s", (kind, details) => {
    it.each(details.map((detail, index) => [index, detail] as const))("case %i", (_, detail) => {
      const effect = { kind: kind as TileEffectKind, playerId: "p1", from: 3, to: 9, ...detail };
      expect(bannerOf(effect)).toMatchSnapshot();
    });
  });
});
