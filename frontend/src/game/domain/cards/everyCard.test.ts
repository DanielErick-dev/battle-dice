import { describe, expect, it } from "vitest";
import type { AbilityId } from "../abilities/ability";
import { abilityCycle } from "../abilities/charge";
import { botMove } from "../bots/simpleBot";
import type { BoardDefinition } from "../board/board";
import { INK_MAX } from "../characters/scribe/prophecy";
import type { Frog, Spider, Wolf } from "../characters/morwen/types";
import type { Undead } from "../characters/necromancer/types";
import { GameRuleError, type GameErrorCode } from "../core/errors";
import type { CardInstance, GameState, Player } from "../core/state";
import type { GameTransition } from "../handlers/types";
import { card, cards, expectRuleError, hasEvent, newGame, play, playerOf, roll, send, withPlayers } from "../testing";
import { CARD_CATALOG, cardCost, DIVINE_CARDS, type CardId } from "./catalog";

/** Heaven's track is 101–118 (in at 40, out at 48), hell's 119–136 (in at 44, out at 52). */
const BOARD: BoardDefinition = {
  size: 100,
  effects: {
    12: { kind: "trap", to: 8 },
    15: { kind: "curse", curse: "drain" },
    20: { kind: "skipTurn" },
    25: { kind: "portal", to: 30 },
    32: { kind: "advance", to: 35 },
    40: { kind: "portal", to: 48, realm: "celestial" },
    44: { kind: "portal", to: 52, realm: "infernal" },
    55: { kind: "card" },
    58: { kind: "extraTurn" },
  },
};
const HEAVEN = 101;
const HELL = 119;
const HELL_ENTRY = { portal: 44, exit: 52 };

type Options = NonNullable<Parameters<typeof play>[3]>;
type Patch = Partial<Player>;

interface Scene {
  me?: Patch;
  foe?: Patch;
  other?: Patch;
  ally?: Patch;
  table?: (state: GameState) => Partial<GameState>;
}

interface Case extends Scene {
  /** What this way of playing it shows, when the card has more than one. */
  as?: string;
  fused?: boolean;
  choice?: Options;
  dice?: number[];
  seed?: number;
  /** What each one is left with (`me.energy` after paying). */
  after?: Omit<Scene, "table">;
  check?: (after: GameState, played: GameTransition) => void;
}

interface CardCase {
  cost: number;
  plays: readonly [Case, ...Case[]];
  /** Scenes laid over the first play's in which the card must be refused. */
  refused?: readonly (readonly [Scene & { choice?: Options }, GameErrorCode])[];
}

const AIMED: Options = { targetId: "foe" };
const ELSEWHERE: Scene = { foe: { position: HEAVEN + 2 }, other: { position: HEAVEN + 5 } };
const NOBODY_HERE = [[ELSEWHERE, "INVALID_TARGET"]] as const;

const me = (state: GameState) => playerOf(state, "me");
const foe = (state: GameState) => playerOf(state, "foe");
const flame = (tile: number, owner = "me") => ({ tile, owner, turnsLeft: 5, burnsLeft: 1 });
const scarlet = (tile: number) => ({ tile, owner: "me", turnsLeft: 2 });
const wall = (tile: number) => ({ tile, owner: "me", hp: 8, maxHp: 8 });
const charmed = (rounds = 2) => ({ charm: { by: "me", rounds, dizzy: false } });
const snowed = { skipTurns: 2, snowbound: { owner: "me", rounds: 2 } };
const hand = (count: number) => (after: GameState) => expect(me(after).hand).toHaveLength(count);
const ofMine = <K extends "zarek" | "warden" | "tenzai" | "akane">(
  ability: AbilityId,
  key: K,
  patch: Partial<Player[K]>,
) => ({ [key]: { ...playerOf(newGame(BOARD, { x: ability }), "x")[key], ...patch } }) as Patch;
const wolf = (form: Wolf["form"] = "grown"): Wolf => ({
  id: form === "grown" ? "wolf" : form,
  kind: "wolf",
  owner: "me",
  form,
  prey: "foe",
  rounds: { foe: 1 },
  fed: false,
  roundsLeft: form === "grown" ? null : 2,
});
const frog = (tile: number): Frog => {
  return { id: "frog", kind: "frog", owner: "me", form: "grown", tile, roundsLeft: 4, eaten: [], alight: null };
};
const spider = (targets: string[], spots: Record<string, number>): Spider => {
  const web = { roundsLeft: 4, calm: 0, stirred: false, yanked: false, cub: null };
  return { id: "spider", kind: "spider", owner: "me", targets, spots, ...web };
};
const bones = (...tiles: number[]): { dead: Undead[] } => ({
  dead: tiles.map((tile) => ({ id: `dead${tile}`, owner: "me", tile, of: "foe" })),
});
const HOLDS_TRAP = ofMine("theVoid", "zarek", { hold: [{ kind: "trap", back: 4 }] });

const CASES: Readonly<Record<CardId, CardCase>> = {
  windStep: {
    cost: 1,
    plays: [
      { after: { me: { position: 8 } } },
      { as: "onto a trap", me: { position: 9 }, after: { me: { position: 8 } } },
      { as: "under reversed time", me: { reversedRolls: 1 }, after: { me: { position: 2 } } },
      { as: "fused", fused: true, after: { me: { position: 23 } } },
    ],
  },
  healingHerb: {
    cost: 1,
    plays: [
      { me: { energy: 2, burning: 2 }, after: { me: { energy: 7, burning: 0 } } },
      {
        as: "fused",
        fused: true,
        me: { energy: 2, ...{ charm: { by: "foe", rounds: 3, dizzy: false } } },
        after: { me: { energy: 10, abilityCharge: 3, charm: null } },
      },
    ],
  },
  luckyCharm: {
    cost: 2,
    plays: [
      { after: { me: { diceBonuses: [{ amount: 4, rolls: 1 }] } } },
      { as: "fused", fused: true, after: { me: { diceBonuses: [{ amount: 12, rolls: 1 }] } } },
    ],
  },
  arcaneShield: {
    cost: 2,
    plays: [
      { after: { me: { shielded: true } } },
      { as: "fused", fused: true, after: { me: { shielded: true, spectralArmour: 4 } } },
    ],
    refused: [[{ me: { shielded: true } }, "ALREADY_SHIELDED"]],
  },
  ancientScroll: {
    cost: 2,
    plays: [{ check: hand(4) }, { as: "fused", fused: true, check: hand(8) }],
  },
  oracleEye: {
    cost: 2,
    plays: [{ after: { me: { diceBoost: { kind: "best" } } } }],
    refused: [[{ me: { diceBoost: { kind: "double" } } }, "DICE_BOOST_ACTIVE"]],
  },
  arcaneBlast: {
    cost: 2,
    plays: [
      { choice: AIMED, after: { foe: { position: 63 } } },
      { as: "at the start", choice: AIMED, foe: { position: 4 }, after: { foe: { position: 1 } } },
      { as: "fused", fused: true, choice: AIMED, after: { foe: { position: 40 } } },
    ],
    refused: NOBODY_HERE,
  },
  berserkFury: {
    cost: 2,
    plays: [{ after: { me: { diceBoost: { kind: "double" } } } }],
    refused: [[{ me: { diceBoost: { kind: "best" } } }, "DICE_BOOST_ACTIVE"]],
  },
  blindingFlash: { cost: 2, plays: [{ choice: AIMED, after: { foe: { skipTurns: 1 } } }], refused: NOBODY_HERE },
  mysticGate: {
    cost: 3,
    plays: [{ after: { me: { position: 30 } } }],
    refused: [[{ me: { position: 60 } }, "NO_PORTAL_AHEAD"]],
  },
  fateRune: {
    cost: 3,
    plays: [{ choice: { value: 4 }, after: { me: { diceBoost: { kind: "fixed", value: 4 } } } }],
    refused: [
      [{ choice: { value: 7 } }, "INVALID_VALUE"],
      [{ me: { diceBoost: { kind: "best" } } }, "DICE_BOOST_ACTIVE"],
    ],
  },
  ancestralAwakening: { cost: 3, plays: [{ after: { me: { diceBonuses: [{ amount: 3, rolls: 2 }] } } }] },
  abyssCall: {
    cost: 3,
    plays: [{ choice: AIMED, after: { foe: { position: HELL, realmEntry: { portal: 70, exit: 70 } } } }],
    refused: NOBODY_HERE,
  },
  fateSwap: {
    cost: 10,
    plays: [{ choice: AIMED, after: { me: { position: 70 }, foe: { position: 5 } } }],
    refused: NOBODY_HERE,
  },
  friendlyShove: {
    cost: 2,
    plays: [
      { ally: { position: 75 }, choice: { targetId: "ally" }, after: { ally: { position: 78 } } },
      {
        as: "onto an extra turn",
        ally: { position: 55 },
        choice: { targetId: "ally" },
        after: { ally: { position: 58 } },
      },
    ],
    refused: [[{ choice: AIMED }, "INVALID_TARGET"]],
  },
  sharedBreath: {
    cost: 2,
    plays: [
      { ally: { energy: 4, skipTurns: 2 }, choice: { targetId: "ally" }, after: { ally: { energy: 7, skipTurns: 1 } } },
    ],
    refused: [[{ choice: AIMED }, "INVALID_TARGET"]],
  },
  battleCry: {
    cost: 2,
    plays: [
      {
        ally: {},
        after: {
          me: { diceBonuses: [{ amount: 3, rolls: 1 }] },
          ally: { diceBonuses: [{ amount: 3, rolls: 1 }] },
          foe: { diceBonuses: [] },
        },
      },
    ],
  },
  celestialLight: {
    cost: 0,
    plays: [
      { me: { energy: 1 }, after: { me: { energy: 10 } } },
      { as: "fused", fused: true, me: { energy: 1 }, after: { me: { energy: 10, abilityCharge: 3 } } },
    ],
    refused: [[{ me: { energy: 10 } }, "ENERGY_FULL"]],
  },
  heavenlyAegis: {
    cost: 2,
    plays: [
      { after: { me: { spectralArmour: 3, divineAegis: 3, shielded: false } } },
      { as: "fused", fused: true, after: { me: { spectralArmour: 9, divineAegis: 9, shielded: true } } },
    ],
  },
  ascension: {
    cost: 2,
    plays: [
      { after: { me: { abilityCharge: 3 } }, check: ({ bonusTurn }) => expect(bonusTurn).toBe(false) },
      {
        as: "fused",
        fused: true,
        after: { me: { abilityCharge: 3 } },
        check: ({ bonusTurn }) => expect(bonusTurn).toBe(true),
      },
    ],
    refused: [[{ me: { abilityCharge: 3 } }, "ABILITY_ALREADY_READY"]],
  },
  hellDebt: {
    cost: 3,
    plays: [
      {
        me: { hellWounds: ["energy", "card"] },
        choice: AIMED,
        after: { me: { hellWounds: [] }, foe: { soulMark: { by: "me", wounds: ["energy", "card"] } } },
      },
      {
        as: "on a soul already marked",
        me: { hellWounds: ["turn"] },
        foe: { soulMark: { by: "other", wounds: ["card"] } },
        choice: AIMED,
        after: { foe: { soulMark: { by: "me", wounds: ["card", "turn"] } } },
      },
    ],
    refused: [
      [{ me: { position: HELL + 4, realmEntry: HELL_ENTRY } }, "STILL_IN_HELL"],
      [{ me: { hellWounds: [] } }, "NO_HELL_WOUNDS"],
    ],
  },
  shootingStar: {
    cost: 4,
    plays: [
      { foe: { position: 18 }, other: { position: 19 }, after: { me: { position: 18 } } },
      { as: "beside a rival on a trap", foe: { position: 12 }, after: { me: { position: 8 }, foe: { position: 12 } } },
      { as: "at the edge of its reach", me: { position: 2 }, foe: { position: 17 }, after: { me: { position: 17 } } },
    ],
    refused: [
      [{ foe: { position: 21 }, other: { position: 4 } }, "NO_STAR_TARGET"],
      [{ foe: { position: 5 }, other: { position: 60 } }, "NO_STAR_TARGET"],
      [{ me: { position: HELL }, foe: { position: HELL + 3 } }, "NO_STAR_TARGET"],
    ],
  },
  answeredPrayer: {
    cost: 4,
    plays: [{ check: (after) => expect(DIVINE_CARDS).toContain(me(after).hand.at(-1)?.cardId) }],
  },
  goldenHourglass: {
    cost: 2,
    plays: [
      {
        check: (after) => {
          const again = roll(after, "me", 1).state;
          expect(again.currentPlayerIndex).toBe(0);
          expect(roll(again, "me", 1).state.currentPlayerIndex).toBe(1);
        },
      },
    ],
  },

  blindJustice: {
    cost: 1,
    plays: [{ after: { me: { position: 13 }, foe: { position: 74 }, other: { position: 64 } } }],
  },
  confiscation: {
    cost: 2,
    plays: [{ choice: AIMED, after: { foe: { hand: [] } }, check: hand(4) }],
    refused: NOBODY_HERE,
  },
  justiceMark: { cost: 2, plays: [{ after: { foe: { justiceMarks: 1 }, other: { justiceMarks: 1 } } }] },
  containmentDecree: { cost: 3, plays: [{ after: { foe: { containedRolls: 3 }, other: { containedRolls: 3 } } }] },
  finalJudgment: {
    cost: 5,
    // 65 tiles apart: 22 × 2.
    plays: [{ choice: AIMED, dice: [2], after: { me: { position: 49 }, foe: { position: 70 } }, check: hand(1) }],
    refused: [
      [{ choice: { sacrificeUids: [] } }, "INVALID_SACRIFICE"],
      [{ me: { hand: [] } }, "NO_SACRIFICE"],
    ],
  },
  hotBlood: {
    cost: 1,
    plays: [
      {
        me: ofMine("fireZone", "akane", { innerFlame: 2 }),
        foe: { position: 11 },
        other: { position: 13 },
        after: { foe: { position: 5 }, other: { position: 13 } },
        check: (after) => expect(me(after).akane.innerFlame).toBe(0),
      },
    ],
    refused: [[{ me: ofMine("fireZone", "akane", {}) }, "NO_INNER_FLAME"]],
  },
  emberStep: {
    cost: 1,
    plays: [
      {
        table: () => ({ scarletFlames: [scarlet(7)] }),
        check: (after) => expect(me(roll(after, "me", 2).state).position).toBe(8),
      },
    ],
  },
  scarletFever: {
    cost: 2,
    plays: [
      {
        after: { foe: { burning: 2 }, other: { burning: 0 } },
        check: ({ scarletFlames }) =>
          expect(scarletFlames.map(({ tile }) => tile)).toEqual([65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75]),
      },
    ],
  },
  pureFuel: { cost: 3, plays: [{ check: (after) => expect(me(after).akane.fuelRolls).toBe(2) }] },
  scarletSupernova: {
    cost: 5,
    plays: [
      {
        table: () => ({ scarletFlames: [scarlet(80), scarlet(81)] }),
        foe: { burning: 2, burnedBy: "me" },
        after: { me: { position: 11 }, foe: { burning: 0 } },
        check: ({ scarletFlames }) => expect(scarletFlames).toEqual([]),
      },
    ],
    refused: [[{ foe: { burning: 0 }, table: () => ({ scarletFlames: [] }) }, "NO_FIRE"]],
  },
  voidHunger: {
    cost: 2,
    plays: [{ after: { me: { abilityCharge: 3 } } }],
    refused: [[{ me: { abilityCharge: 4 } }, "ABILITY_ALREADY_READY"]],
  },
  hungryRift: {
    cost: 2,
    plays: [
      {
        after: { me: { position: 5, abilityCharge: 1 } },
        check: (after) => {
          expect(me(after).zarek.hold).toEqual([{ kind: "trap", back: 4 }]);
          expect(after.destroyedTraps).toEqual([12]);
        },
      },
    ],
    refused: [[{ me: { position: 60 } }, "NO_HARM_AHEAD"]],
  },
  voidEcho: {
    cost: 3,
    plays: [{ me: HOLDS_TRAP, check: (after) => expect(me(after).zarek.hold).toHaveLength(2) }],
    refused: [[{ me: ofMine("theVoid", "zarek", {}) }, "VOID_EMPTY"]],
  },
  riftCall: {
    cost: 3,
    // His rift opened after 40 is tile 137 and throws whoever lands on it 4 back.
    plays: [
      {
        me: HOLDS_TRAP,
        table: (state) => send(state, { type: "placeVoid", playerId: "me", index: 0, tile: 60 }).state,
        choice: AIMED,
        after: { foe: { position: 57 } },
      },
    ],
    refused: [[{ table: () => ({}) }, "INVALID_TARGET"]],
  },
  voidApex: {
    cost: 5,
    plays: [
      {
        other: { spectralArmour: 2 },
        after: { foe: { voidBound: { owner: "me", turns: 3 } }, other: { voidBound: null } },
      },
    ],
  },

  bloodTear: {
    cost: 2,
    plays: [
      {
        after: { me: { abilityCharge: 3 } },
        check: ({ blackFlames }) => expect(blackFlames).toMatchObject([{ tile: 4 }]),
      },
    ],
  },
  scarletMirage: {
    cost: 2,
    plays: [
      { table: () => ({ blackFlames: [flame(74)] }), choice: AIMED, after: { foe: { position: 64, energy: 8 } } },
    ],
    refused: [[{ foe: { position: 81 } }, "INVALID_TARGET"]],
  },
  amaterasuBreeze: {
    cost: 3,
    plays: [
      {
        table: () => ({ blackFlames: [flame(80)] }),
        after: { me: { position: 9 } },
        check: ({ blackFlames }) =>
          expect(blackFlames).toMatchObject([
            { tile: 80, turnsLeft: 10, burnsLeft: 3 },
            { tile: 81, turnsLeft: 10, burnsLeft: 2 },
          ]),
      },
    ],
    refused: [[{ table: () => ({}) }, "NO_BLACK_FIRE"]],
  },
  susanooSword: {
    cost: 3,
    plays: [
      { after: { me: { position: 9, spectralArmour: 2 } } },
      {
        as: "in the Susanoo",
        me: { spectralArmour: 2 },
        foe: { position: 10 },
        after: { me: { position: 13 }, foe: { position: 5 } },
      },
    ],
  },
  eternalEclipse: {
    cost: 5,
    plays: [
      {
        after: {
          me: { spectralArmour: 3, abilityCharge: 3 },
          foe: { position: 62, energy: 8 },
          other: { position: 52, energy: 8 },
        },
        check: ({ blackFlames }) => expect(blackFlames.map(({ tile }) => tile)).toEqual([72, 73, 62, 63]),
      },
    ],
  },
  frostBreath: {
    cost: 1,
    plays: [
      {
        after: { me: { abilityCharge: 3 } },
        check: ({ enchantedTiles }) => expect(enchantedTiles).toEqual([{ tile: 5, owner: "me" }]),
      },
    ],
  },
  slipperyTrack: {
    cost: 2,
    plays: [
      {
        table: () => ({ enchantedTiles: [{ tile: 67, owner: "me" }] }),
        choice: AIMED,
        after: { me: { abilityCharge: 2 }, foe: { position: 67, skipTurns: 2, snowbound: { owner: "me", rounds: 2 } } },
      },
    ],
    refused: [[{ foe: { position: 72 } }, "INVALID_TARGET"]],
  },
  crystalWings: {
    cost: 3,
    plays: [
      {
        table: () => ({ enchantedTiles: [9, 14].map((tile) => ({ tile, owner: "me" })) }),
        after: { me: { position: 19, abilityCharge: 3 } },
      },
    ],
    refused: [[{ me: { position: 14 } }, "NO_SNOW_AHEAD"]],
  },
  glacialHarvest: {
    cost: 3,
    plays: [
      {
        me: { energy: 5 },
        foe: snowed,
        other: snowed,
        after: { me: { energy: 4 }, other: { energy: 8 } },
        check: (after) => expect([me(after).hand.length, foe(after).hand.length]).toEqual([3, 1]),
      },
    ],
    refused: [[{ foe: { snowbound: null }, other: { snowbound: null } }, "NO_SNOWBOUND"]],
  },
  absoluteZero: {
    cost: 5,
    plays: [
      {
        after: { foe: snowed, other: snowed },
        check: ({ enchantedTiles }) => {
          expect(enchantedTiles.map(({ tile }) => tile)).toEqual(expect.arrayContaining([12, 15]));
          expect(enchantedTiles).toHaveLength(3);
        },
      },
      {
        as: "in the Eternal Winter",
        table: () => ({ winter: { owner: "me", frontier: 10, iced: [] } }),
        check: ({ winter }) => expect(winter?.frontier).toBe(26),
      },
    ],
  },
  silentStep: {
    cost: 1,
    plays: [
      { after: { me: { abilityCharge: 3, position: 5 } }, check: (after) => expect(me(after).warden.shadow).toBe(1) },
      {
        as: "already unseen",
        me: ofMine("faceTheft", "warden", { shadow: 2 }),
        after: { me: { abilityCharge: 3, position: 8 } },
      },
    ],
  },
  ghostTrap: {
    cost: 2,
    plays: [
      {
        check: ({ specters }) => {
          expect(specters).toHaveLength(2);
          for (const { tile } of specters) expect(tile > 5 && tile <= 15).toBe(true);
        },
      },
    ],
  },
  hollowClone: {
    cost: 3,
    plays: [{ check: (after) => expect(me(after).warden.clone).toBe(5) }],
    refused: [[{ me: ofMine("faceTheft", "warden", { clone: 8 }) }, "CLONE_ALREADY_UP"]],
  },
  hollowMirror: {
    cost: 3,
    plays: [
      {
        me: ofMine("faceTheft", "warden", { stolen: ["dormantFury"] }),
        check: (after) => {
          const fired = send(after, { type: "useStolenAbility", playerId: "me", slot: 0 }).state;
          expect(fired.abilityInUse).toBe("dormantFury");
          expect(me(fired).warden.stolen).toEqual(["dormantFury"]);
        },
      },
    ],
    refused: [[{ me: ofMine("faceTheft", "warden", {}) }, "NO_STOLEN_ABILITY"]],
  },
  facelessEclipse: {
    cost: 5,
    plays: [
      {
        foe: { abilityCharge: 2 },
        after: { me: { energy: 9 }, foe: { abilityCharge: 0, energy: 8, hand: [] }, other: { energy: 8 } },
        check: (after) => {
          expect(me(after).warden.shadow).toBe(3);
          expect(me(after).hand).toHaveLength(4);
          expect(after.specters.map(({ tile }) => tile)).toEqual([72, 62]);
        },
      },
    ],
  },
  purifyingUndertow: {
    cost: 1,
    plays: [
      { after: { me: { abilityCharge: 3 } }, check: ({ floodedTiles }) => expect(floodedTiles).toEqual([5, 6, 7]) },
    ],
  },
  reverseCurrent: {
    cost: 3,
    plays: [
      {
        table: () => ({ floodedTiles: [70] }),
        check: (after) => expect(foe(roll(roll(after, "me", 1).state, "foe", 3).state).position).toBe(67),
      },
    ],
  },
  currentTunnel: {
    cost: 3,
    // Out at 34, surfing 3 on, and the whirlpool at 5 takes the one 6 tiles off.
    plays: [
      {
        table: () => ({ floodedTiles: [5, 9, 34, 37] }),
        foe: { position: 11 },
        after: { me: { position: 37 }, foe: { position: 5 }, other: { position: 60 } },
      },
    ],
    refused: [[{ table: () => ({ floodedTiles: [9] }) }, "NO_WATER_AHEAD"]],
  },
  seaDragonDive: {
    cost: 3,
    plays: [
      {
        after: { foe: { skipTurns: 1 }, other: { skipTurns: 1 } },
        check: (after) => {
          expect(after.floodedTiles).toEqual([70, 71, 72]);
          expect(me(after).auric.leviathan).toBe(6);
        },
      },
    ],
  },
  sunkenDeluge: {
    cost: 5,
    plays: [
      {
        table: () => ({ blackFlames: [flame(66, "foe")], seals: [{ tile: 7, kind: "flesh", owner: "me" }] }),
        after: { foe: { position: 66, skipTurns: 1 }, other: { position: 66, skipTurns: 1 } },
        check: ({ blackFlames, floodedTiles, seals }) => {
          expect(blackFlames).toEqual([]);
          expect(seals).toHaveLength(1);
          expect(floodedTiles).toEqual([66, 67, 68]);
        },
      },
      {
        as: "in the Sunken Kingdom",
        table: () => ({ floodedTiles: Array.from({ length: 20 }, (_, index) => 75 + index) }),
        after: { me: { position: 12 - 4 } },
      },
    ],
  },
  selfFlagellation: {
    cost: 1,
    plays: [{ after: { me: { position: 3, abilityCharge: 2, scribe: { ink: 2 } } } }],
  },
  bloodAndAshSeals: {
    cost: 2,
    plays: [
      {
        me: { position: 80 },
        check: ({ seals }) => {
          expect(seals.map(({ kind }) => kind).sort()).toEqual(["ash", "flesh"]);
          for (const { tile } of seals) expect(tile !== 80 && Math.abs(tile - 80) <= 12).toBe(true);
        },
      },
    ],
  },
  tamperedClause: {
    cost: 3,
    plays: [
      {
        choice: { ...AIMED, clauses: ["hasty", "restless"] },
        check: (after) => expect(foe(after).prophecy?.clauses).toEqual(["hasty", "restless"]),
      },
    ],
    refused: [[{ choice: { clauses: ["hasty"] } }, "INVALID_CLAUSES"], ...NOBODY_HERE],
  },
  cursedHandSpasm: {
    cost: 3,
    plays: [
      { choice: AIMED, foe: { hand: [card("windStep")] }, after: { foe: { position: 73, energy: 10, hand: [] } } },
      {
        as: "a poisoned card",
        choice: AIMED,
        foe: { hand: [{ ...card("arcaneBlast"), poisoned: true }] },
        after: { foe: { position: 63 }, me: { position: 5 } },
      },
    ],
    refused: NOBODY_HERE,
  },
  livingGrimoire: {
    cost: 5,
    // Two of the foe's cards poisoned: +2 energy, 4 tiles.
    plays: [
      {
        choice: { clauses: ["hasty", "restless", "approach"] },
        after: { me: { position: 9, energy: 7, scribe: { ink: 4 } } },
        check: (after) => {
          expect(foe(after).hand.every((held) => held.poisoned)).toBe(true);
          expect(foe(after).prophecy?.clauses).toHaveLength(3);
        },
      },
    ],
    refused: [[{ choice: { clauses: [] } }, "INVALID_CLAUSES"]],
  },
  sealedScroll: { cost: 1, plays: [{}] },
  scentOfBlood: {
    cost: 1,
    plays: [
      { after: { me: { position: 8 } } },
      { as: "with prey ahead", foe: { position: 13 }, after: { me: { position: 10 }, foe: { position: 13 } } },
    ],
  },
  doubleImpact: {
    cost: 2,
    plays: [
      {
        foe: { position: 7 },
        me: { position: 6 },
        other: { position: 13 },
        check: (after) => expect(foe(roll(after, "me", 1).state).position).toBe(1),
      },
    ],
  },
  glacialPunch: {
    cost: 4,
    plays: [
      {
        check: ({ crystals }) => {
          expect(crystals.map(({ tile }) => tile)).toEqual([71, 72, 73, 74, 75, 61, 62, 63, 64, 65]);
          expect(crystals.every(({ roundsLeft }) => roundsLeft === 3)).toBe(true);
        },
      },
    ],
  },
  avalanche: {
    cost: 3,
    plays: [
      { me: { energy: 5 }, foe: { position: 9 }, after: { me: { position: 14, energy: 3 }, foe: { position: 3 } } },
    ],
  },
  glacialHunt: {
    cost: 5,
    plays: [
      {
        me: { position: 60 },
        foe: { position: 65 },
        other: { position: 74 },
        after: {
          me: { position: 70, energy: 7, untamed: 3 },
          foe: { position: 55, moveDebt: 10 },
          other: { position: 64, moveDebt: 10 },
        },
        check: ({ crystals }) => expect(crystals).toHaveLength(10),
      },
    ],
  },
  swiftPrayer: { cost: 1, plays: [{ after: { me: { abilityCharge: 2 } } }] },
  graceFlight: {
    cost: 2,
    plays: [{ foe: { hand: cards("ascension", "celestialLight") }, after: { me: { position: 11 } } }],
  },
  firmamentPortal: {
    cost: 3,
    plays: [{ after: { me: { position: HEAVEN } } }],
    refused: [[{ me: { position: 41 } }, "NO_HEAVEN_AHEAD"]],
  },
  holyPillar: {
    cost: 4,
    plays: [
      {
        check: (after) => {
          expect(me(after).blessings).toHaveLength(1);
          const wings = me(after).blessings[0]?.kind === "wings" ? 2 : 0;
          expect(me(roll(after, "me", 1).state).position).toBe(8 + wings);
        },
      },
    ],
  },
  seraphJudgment: {
    cost: 5,
    plays: [
      {
        me: { blessings: [{ kind: "wings", turnsLeft: 3, fresh: false }] },
        foe: { position: HEAVEN + 2 },
        choice: { blessings: ["halo", "spring"] },
        after: {
          me: {
            position: 15,
            blessings: [
              { kind: "wings", turnsLeft: 6, fresh: false },
              { kind: "halo", turnsLeft: 6, fresh: true },
              { kind: "spring", turnsLeft: 6, fresh: true },
            ],
          },
        },
      },
    ],
    refused: [[{ choice: { blessings: ["halo"] } }, "INVALID_GRACE"]],
  },
  darkRite: { cost: 1, plays: [{ after: { me: { abilityCharge: 2 } } }] },
  celestialDesecration: {
    cost: 2,
    plays: [
      {
        foe: { hand: cards("ascension", "windStep", "celestialLight") },
        choice: AIMED,
        check: (after) => expect(foe(after).hand.map(({ cardId }) => cardId)).toEqual(["windStep"]),
      },
    ],
    refused: NOBODY_HERE,
  },
  abyssRift: {
    cost: 3,
    plays: [{ choice: AIMED, after: { me: { abilityCharge: 1 }, foe: { position: HELL } } }],
    refused: NOBODY_HERE,
  },
  ashAura: {
    cost: 4,
    plays: [
      {
        foe: { position: 13 },
        other: { position: 14 },
        after: { foe: { energy: 8 }, other: { energy: 10 } },
        check: (after) => expect(foe(after).hand).toHaveLength(1),
      },
    ],
  },
  apocalypseFall: {
    cost: 5,
    plays: [
      {
        after: { foe: { position: HELL, moveDebt: 5 }, other: { position: HELL, moveDebt: 5 } },
        check: (after) => expect(roll(after, "me", 2).state.hellGates).toEqual([{ tile: 6, owner: "me" }]),
      },
    ],
  },
  enchantedKiss: {
    cost: 2,
    plays: [{ foe: charmed(1), choice: AIMED, after: { foe: charmed(5) } }],
    refused: NOBODY_HERE,
  },
  forcedWaltz: {
    cost: 2,
    plays: [{ foe: charmed(), other: charmed(), after: { foe: { position: 60 }, other: { position: 70 } } }],
    refused: [[{ other: { charm: null } }, "NOT_ENOUGH_CHARMED"]],
  },
  borrowedHeart: {
    cost: 0,
    plays: [
      {
        me: { energy: 2 },
        foe: { ...charmed(), energy: 6 },
        after: { me: { energy: 7 }, foe: { energy: 1 } },
        check: ({ cardsPlayedThisTurn }) => expect(cardsPlayedThisTurn).toBe(0),
      },
    ],
    refused: [
      [{ me: { energy: 10 } }, "ENERGY_FULL"],
      [{ foe: { energy: 0 } }, "NO_CHARMED_ENERGY"],
    ],
  },
  loveShield: {
    cost: 2,
    plays: [
      {
        other: charmed(),
        check: (after) => {
          const struck = play(turnOfFoeWith(after, "arcaneBlast"), "foe", "strike", { targetId: "me" }).state;
          expect([me(struck).position, playerOf(struck, "other").position]).toEqual([5, 53]);
          expect(me(struck)).toMatchObject({ enchantress: { loveShield: null }, discard: [{ cardId: "loveShield" }] });
        },
      },
    ],
    refused: [[{ me: { enchantress: { loveShield: card("loveShield", "up") } } }, "LOVE_SHIELD_UP"]],
  },
  grandBall: {
    cost: 5,
    plays: [
      {
        choice: {
          dance: [
            { targetId: "foe", steps: -10 },
            { targetId: "other", steps: 10 },
          ],
        },
        after: { foe: { position: 60, ...charmed(5) }, other: { position: 70, ...charmed(5) } },
      },
    ],
    refused: [[{ choice: { dance: [{ targetId: "foe", steps: 11 }] } }, "INVALID_DANCE"]],
  },
  coinToss: {
    cost: 0,
    plays: [
      {
        as: "heads",
        me: { energy: 2 },
        seed: 7,
        after: { me: { position: 5, energy: 5 } },
        check: ({ cardsPlayedThisTurn }) => expect(cardsPlayedThisTurn).toBe(0),
      },
      {
        as: "tails",
        me: { energy: 2 },
        seed: 1,
        after: { me: { position: 2, energy: 2 } },
        check: ({ cardsPlayedThisTurn }) => expect(cardsPlayedThisTurn).toBe(1),
      },
    ],
  },
  markedCard: {
    cost: 4,
    plays: [{ after: { me: { luckRigged: true } } }],
    refused: [[{ me: { luckRigged: true } }, "LUCK_ALREADY_RIGGED"]],
  },
  bluff: {
    cost: 2,
    plays: [
      {
        choice: AIMED,
        foe: { hand: cards("windStep", "oracleEye") },
        check: (after) => {
          const marked = foe(after).hand.find(({ bluffedBy }) => bluffedBy === "me");
          const called = play(turnOfFoe(after), "foe", marked?.uid ?? "").state;
          expect(called.pendingBluff).toMatchObject({ playerId: "foe", by: "me" });
          expect(foe(called)).toMatchObject({ position: 70, diceBoost: null });
        },
      },
    ],
    refused: [[{ foe: { hand: [] } }, "INVALID_TARGET"]],
  },
  roulette: {
    cost: 2,
    plays: [
      {
        as: "won",
        me: { energy: 4 },
        other: { position: 61 },
        choice: { colour: "red" },
        seed: 7,
        after: { me: { position: 5, energy: 4 }, foe: { position: 65 }, other: { position: 61 } },
      },
      { as: "lost", choice: { colour: "red" }, seed: 1, after: { me: { position: 2 }, foe: { position: 70 } } },
    ],
    refused: [
      [{ choice: { colour: undefined } }, "INVALID_COLOUR"],
      [ELSEWHERE, "NO_ONE_HERE"],
    ],
  },
  allIn: {
    cost: 5,
    plays: [
      { as: "3–5", dice: [4], other: { hand: cards("fateRune") }, after: { other: { hand: [] } }, check: hand(3) },
      { as: "1–2", dice: [2], after: { me: { hand: [] } } },
      { as: "6", dice: [6], after: { me: { energy: 10 }, foe: { hand: [] } }, check: hand(3) },
      {
        as: "1–2 with the luck rigged",
        me: { luckRigged: true },
        dice: [1],
        after: { me: { energy: 10, luckRigged: false } },
        check: hand(3),
      },
    ],
    refused: [[{ me: { hand: cards("windStep") }, choice: { sacrificeUids: ["c0"] } }, "NO_SACRIFICE"]],
  },
  whistle: {
    cost: 1,
    plays: [
      {
        as: "to the wolf",
        choice: { beastId: "wolf" },
        table: () => ({ beasts: [wolf()] }),
        after: { foe: { position: 66 } },
        check: ({ beasts }) => expect(beasts).toMatchObject([{ id: "wolf", rounds: { foe: 1 } }]),
      },
      {
        as: "to the spider",
        choice: { beastId: "spider" },
        foe: { position: 62 },
        table: () => ({ beasts: [spider(["foe"], { foe: 62 })] }),
        after: { foe: { position: 59 } },
      },
      {
        as: "to a frog",
        choice: { beastId: "frog", targetId: "foe" },
        foe: { position: 76 },
        table: () => ({ beasts: [frog(80)] }),
        after: { foe: { position: 80, skipTurns: 1, swallowed: { beastId: "frog", back: 10 } } },
      },
    ],
    refused: [
      [{ table: () => ({ beasts: [] }) }, "NO_BEAST"],
      [{ choice: { beastId: "nobody" } }, "INVALID_BEAST"],
    ],
  },
  preyScent: {
    cost: 2,
    plays: [
      {
        table: () => ({ beasts: [wolf()] }),
        check: ({ beasts }) => expect(beasts).toMatchObject([{ form: "grown" }, { form: "twin", prey: "foe" }]),
      },
    ],
    refused: [
      [{ table: () => ({ beasts: [] }) }, "NO_WOLF"],
      [{ table: () => ({ beasts: [wolf(), wolf("twin")] }) }, "TWIN_ALREADY_OUT"],
    ],
  },
  metamorphosis: {
    cost: 3,
    plays: [
      { as: "a wolf with nobody near", choice: { form: "wolf" }, me: { position: 6 }, after: { me: { position: 16 } } },
      {
        as: "a wolf behind a rival",
        choice: { form: "wolf" },
        other: { position: 19 },
        after: { me: { position: 18 }, other: { position: 19 } },
      },
      { as: "a frog", choice: { form: "frog" }, me: { position: 45 }, after: { me: { position: 60 } } },
      {
        as: "a spider",
        choice: { form: "spider" },
        foe: { position: 14 },
        other: { position: 2 },
        after: { me: { position: 11, morwen: { doll: 0, moon: 0, cling: { target: "foe", rounds: 2 } } } },
      },
    ],
    refused: [
      [{ me: { position: HEAVEN } }, "BEASTS_STAY_OUT"],
      [{ choice: { form: "spider" } }, "INVALID_FORM"],
    ],
  },
  brood: {
    cost: 3,
    plays: [
      {
        table: () => ({ beasts: [wolf(), frog(80)] }),
        check: ({ beasts }) =>
          expect(beasts.slice(2)).toMatchObject([
            { kind: "wolf", form: "cub", prey: "other" },
            { kind: "frog", form: "cub", tile: 60 },
          ]),
      },
    ],
    refused: [[{ table: () => ({ beasts: [] }) }, "NO_BEAST"]],
  },
  crimsonMoon: {
    cost: 5,
    plays: [{ after: { me: { morwen: { doll: 0, moon: 2, cling: null } } } }],
  },
  plagueBreath: {
    cost: 1,
    plays: [
      {
        foe: { position: 14 },
        other: { position: 12 },
        choice: AIMED,
        after: { foe: { plague: { by: "me", rounds: 4 } }, other: { plague: null } },
      },
    ],
    refused: [
      [{ foe: { position: 16 } }, "INVALID_TARGET"],
      [{ foe: { position: 16 }, other: { position: 60 } }, "NO_TARGET_NEAR"],
    ],
  },
  bodySwap: {
    cost: 2,
    plays: [
      {
        choice: { beastId: "dead25" },
        table: () => bones(2, 25),
        after: { me: { position: 25 } },
        check: ({ dead }) =>
          expect(dead.map(({ tile, of }) => [tile, of])).toEqual([
            [2, "foe"],
            [5, "me"],
          ]),
      },
    ],
    refused: [
      [{ table: () => bones(26) }, "NO_BODY_NEAR"],
      [{ choice: { beastId: "dead40" } }, "INVALID_BODY"],
    ],
  },
  graveHands: {
    cost: 3,
    plays: [
      {
        foe: { position: 10 },
        after: { foe: { position: 8 }, other: { position: 8 } },
        check: ({ souls }) => expect(souls.length).toBeGreaterThan(0),
      },
    ],
    refused: [[ELSEWHERE, "NO_TRAP_TO_PULL_TO"]],
  },
  boneColossus: {
    cost: 3,
    plays: [
      {
        table: () => bones(2, 3, 4, 90),
        after: { me: { necromancer: { colossus: 3, night: 0 } } },
        check: ({ dead }) => expect(dead.map(({ tile }) => tile)).toEqual([90]),
      },
    ],
    refused: [
      [{ table: () => bones(7, 20) }, "NOT_ENOUGH_DEAD"],
      [{ me: { necromancer: { colossus: 1, night: 0 } } }, "COLOSSUS_ALREADY_UP"],
    ],
  },
  nightOfTheDead: {
    cost: 5,
    plays: [{ table: () => bones(20), after: { me: { necromancer: { colossus: 0, night: 3 } } } }],
    refused: [[{ table: () => bones() }, "NO_DEAD"]],
  },
  tectonicFortification: {
    cost: 1,
    plays: [
      { check: ({ elementals }) => expect(elementals.walls).toEqual([{ tile: 71, owner: "me", hp: 6, maxHp: 6 }]) },
      {
        as: "with a wall up",
        table: ({ elementals }) => ({ elementals: { ...elementals, walls: [wall(80)] } }),
        check: ({ elementals }) => expect(elementals.walls).toMatchObject([{ tile: 80, hp: 16, maxHp: 16 }]),
      },
    ],
  },
  riptideLash: {
    cost: 2,
    plays: [
      { check: ({ elementals }) => expect(elementals.tethers).toMatchObject([{ target: "other", turnsLeft: 2 }]) },
      {
        as: "with a bond",
        table: ({ elementals }) => ({
          elementals: { ...elementals, tethers: [{ owner: "me", target: "foe", turnsLeft: 2, share: 0.5 }] },
        }),
        after: { me: { position: 70 }, foe: { position: 5 } },
      },
    ],
    refused: [[{ me: { position: 80 } }, "NO_TARGET_AHEAD"]],
  },
  forcedTailwind: {
    cost: 2,
    plays: [{ choice: AIMED, after: { foe: { diceBonuses: [{ amount: 3, rolls: 1 }] } } }],
    refused: NOBODY_HERE,
  },
  elementalExchange: {
    cost: 3,
    plays: [
      {
        table: ({ elementals }) => ({ elementals: { ...elementals, breezes: [{ owner: "me", doubled: false }] } }),
        choice: { element: "earth" },
        check: ({ elementals }) => {
          expect(elementals.breezes).toEqual([]);
          expect(elementals.walls).toMatchObject([{ tile: 71, hp: 16 }]);
        },
      },
    ],
    refused: [
      [{ choice: { element: "wind" } }, "NO_CREATION"],
      [{ table: () => ({}) }, "NO_CREATION"],
      [{ choice: { element: undefined } }, "INVALID_ELEMENT"],
    ],
  },
  elementalConvergence: {
    cost: 5,
    plays: [
      {
        after: { me: { abilityCharge: 5, diceBonuses: [{ amount: 3, rolls: 1 }] } },
        check: (after) => {
          expect(after.elementals).toMatchObject({
            walls: [{ tile: 71, hp: 8 }],
            tethers: [{ target: "foe", turnsLeft: 4 }],
            breezes: [{ owner: "me", doubled: false }],
          });
          expect(me(after).tenzai).toMatchObject({ converged: 2, combustion: { multiplier: 2, push: 6 } });
        },
      },
    ],
  },
  catalyticStep: {
    cost: 1,
    plays: [
      { after: { me: { position: 16 } } },
      { as: "to hell's gate", me: { position: 42 }, after: { me: { position: HEAVEN } } },
      {
        as: "to a lost turn",
        me: { position: 16 },
        after: { me: { position: 20, skipTurns: 0 } },
        check: (after) => expect(me(after).alchemist.extraTurns).toBe(1),
      },
    ],
    refused: [[{ me: { position: 60 } }, "NO_HARM_TILE_AHEAD"]],
  },
  polarityContamination: {
    cost: 2,
    plays: [
      { foe: { position: 26 }, choice: AIMED, after: { foe: { position: 29 } } },
      { as: "to an extra turn", foe: { position: 56 }, choice: AIMED, after: { foe: { position: 58, skipTurns: 1 } } },
    ],
    refused: [[{ foe: { position: 70 } }, "NO_GIFT_TILE_AHEAD"], ...NOBODY_HERE],
  },
  graveyardRaider: {
    cost: 2,
    plays: [
      {
        foe: { discard: cards("fateRune", "windStep"), graveyard: ["c0", "c1"] },
        check: (after) => {
          expect(after.pendingRaid).toMatchObject({ owner: "me", picks: 2 });
          const picked = send(after, { type: "raidGraveyard", playerId: "me", cardUids: ["c0", "c1"] }).state;
          expect(me(picked).hand).toHaveLength(4);
          expect(foe(picked).discard).toEqual([]);
        },
      },
    ],
  },
  strictEquivalence: {
    cost: 3,
    plays: [{ me: { position: 12 }, choice: AIMED, after: { me: { position: 74 }, foe: { position: 8 } } }],
    refused: [
      [{ me: { position: 5 } }, "NOT_ON_HARM_TILE"],
      [{ foe: { position: 15 } }, "TARGET_ON_HARM_TILE"],
    ],
  },
  magnumOpus: {
    cost: 5,
    plays: [
      {
        after: { me: { hand: [] } },
        check: (after) => {
          expect(foe(after).hand.map(({ cardId }) => cardId)).toEqual(["windStep"]);
          expect(after.inversion).toEqual({ owner: "me", turnsLeft: 5 });
          expect(after.pendingRaid).toMatchObject({ owner: "me", picks: 3 });
        },
      },
    ],
  },
  malwareInjection: { cost: 1, plays: [{ choice: AIMED, after: { foe: { corrupted: 2 } } }], refused: NOBODY_HERE },
  overloadThruster: {
    cost: 2,
    plays: [{ foe: { corrupted: 4 }, after: { me: { position: 10 } } }],
    refused: [[{ foe: { corrupted: 3 } }, "NO_OVERLOADED_OPPONENT"]],
  },
  firewallLock: { cost: 2, plays: [{ choice: AIMED, after: { foe: { silencedTurns: 3 } } }], refused: NOBODY_HERE },
  dataCollapse: {
    cost: 3,
    plays: [{ foe: { corrupted: 1 }, choice: AIMED, after: { foe: { position: 64 } } }],
    refused: NOBODY_HERE,
  },
  apocalypseProtocol: {
    cost: 5,
    // Six in the foe's hand with the two injected: its four real ones burn, 8 tiles.
    plays: [
      {
        foe: { hand: cards("windStep", "windStep", "windStep", "windStep") },
        after: { me: { position: 13 }, foe: { hand: [], corrupted: 2 }, other: { corrupted: 2 } },
      },
    ],
  },
};

/** Meant for the whole table, or the whole team. */
const FOR_ALL: readonly CardId[] = ["blindJustice", "battleCry"];

const IDS = Object.keys(CARD_CATALOG) as CardId[];
const PLAYABLE = IDS.filter((id) => !CARD_CATALOG[id].token);

const turnOfFoe = (state: GameState): GameState => ({ ...state, currentPlayerIndex: 1, cardsPlayedThisTurn: 0 });

function turnOfFoeWith(state: GameState, cardId: CardId): GameState {
  const ready = withPlayers(state, { foe: { hand: [card(cardId, "strike")], energy: 10 } });
  return turnOfFoe(ready);
}

/** `me` about to play the card (uid "it") with two more in hand, `foe` leading and `other` behind; an `ally` only in teams. */
function stage(cardId: CardId, scenes: readonly Scene[], fused = false): GameState {
  const ability = CARD_CATALOG[cardId].exclusive ?? "doubleCast";
  const teamed = scenes.some(({ ally }) => ally);
  const fresh = newGame(BOARD, { me: ability, foe: null, other: null, ...(teamed && { ally: null }) });
  const laid = (id: "me" | "foe" | "other" | "ally"): Patch => Object.assign({}, ...scenes.map((scene) => scene[id]));
  const team = (value: number): Patch => (teamed ? { team: value } : {});
  const it: CardInstance = { ...card(cardId, "it"), ...(fused && { fused }) };
  const mine = laid("me");
  let state = withPlayers(
    { ...fresh, hiddenTraps: [] },
    {
      me: {
        position: 5,
        energy: 10,
        ...team(0),
        ...mine,
        hand: [it, ...(mine.hand ?? cards("windStep", "oracleEye"))],
      },
      foe: { position: 70, energy: 10, hand: cards("windStep", "fateSwap"), ...team(1), ...laid("foe") },
      other: { position: 60, energy: 10, hand: [], ...team(1), ...laid("other") },
      ally: { position: 80, energy: 10, hand: [], ...team(0), ...laid("ally") },
    },
  );
  const table = scenes.findLast((scene) => scene.table)?.table;
  if (table) state = { ...state, ...table(state) };
  return state;
}

/** The card's own choice, with its sacrifice picked unless the case says otherwise. */
function choiceOf(cardId: CardId, ...picks: (Options | undefined)[]): Options {
  const burnt = CARD_CATALOG[cardId].sacrifices ? { sacrificeUids: ["c0"] } : {};
  return Object.assign(burnt, ...picks);
}

const playIt = (state: GameState, choice: Options, { dice, seed }: Case = {}) =>
  send(state, { type: "playCard", playerId: "me", cardUid: "it", ...choice }, dice, seed);

/** Every way each card is played here, for the playback test too. */
export const PLAYS = PLAYABLE.flatMap((cardId) =>
  CASES[cardId].plays.map((scene) => ({
    cardId,
    name: scene.as ? `${cardId}, ${scene.as}` : cardId,
    scene,
    start: () => stage(cardId, [scene], scene.fused),
    run: (state: GameState) => playIt(state, choiceOf(cardId, scene.choice), scene),
  })),
);

describe("every card", () => {
  it("has a case", () => expect(Object.keys(CASES).sort()).toEqual([...IDS].sort()));

  it.each(PLAYS)("$name does what it says", ({ cardId, scene, start, run }) => {
    const before = start();
    const played = run(before);
    const { state } = played;
    expect(cardCost(cardId)).toBe(CASES[cardId].cost);
    expect(me(state).hand.some(({ uid }) => uid === "it")).toBe(false);
    if (cardId !== "loveShield") {
      expect(me(state).discard.map(({ uid }) => uid)).toContain("it");
      expect(me(state).graveyard).toContain("it");
    }
    const paid = { energy: me(before).energy - CASES[cardId].cost };
    const { me: mine, ...others } = scene.after ?? {};
    expect(me(state)).toMatchObject({ ...paid, ...mine });
    for (const [id, patch] of Object.entries(others)) expect(playerOf(state, id)).toMatchObject(patch);
    scene.check?.(state, played);
  });

  it("refuses the token", () => expectRuleError(() => playIt(stage("sealedScroll", []), {}), "SEALED_SCROLL"));

  const refusals = PLAYABLE.flatMap((cardId) =>
    (CASES[cardId].refused ?? []).map(([scene, code], index) => ({ cardId, code, scene, index })),
  );
  it.each(refusals)("$cardId is refused with $code (#$index)", ({ cardId, code, scene }) => {
    const [usual] = CASES[cardId].plays;
    const state = stage(cardId, [usual, scene]);
    expectRuleError(() => playIt(state, choiceOf(cardId, usual.choice, scene.choice), usual), code);
  });

  it.each(PLAYS.filter(({ cardId }) => cardCost(cardId) > 0))("$name needs its energy", ({ cardId, scene }) => {
    const poor = stage(cardId, [scene, { me: { ...scene.me, energy: cardCost(cardId) - 1 } }], scene.fused);
    expectRuleError(() => playIt(poor, choiceOf(cardId, scene.choice), scene), "NOT_ENOUGH_ENERGY");
  });

  const aimed = PLAYS.filter(({ cardId }) => CARD_CATALOG[cardId].targetsOpponent);
  const wardable = aimed.filter(({ cardId }) => !CARD_CATALOG[cardId].spares);
  it.each(wardable)("$name is spent on a protected target, who feels nothing", ({ cardId, scene }) => {
    const before = stage(cardId, [scene, { foe: { divineAegis: 3 } }], scene.fused);
    const played = playIt(before, choiceOf(cardId, scene.choice), scene);
    expect(hasEvent(played.events, "cardBlocked")).toBe(true);
    expect(me(played.state).energy).toBe(me(before).energy - cardCost(cardId));
    const { hand, position, energy, skipTurns } = foe(before);
    expect(foe(played.state)).toMatchObject({ hand, position, energy, skipTurns });
  });

  it.each(aimed)("$name can't be aimed at a teammate", ({ cardId, scene }) => {
    const state = stage(cardId, [scene, { ally: {}, foe: { team: 0 } }], scene.fused);
    expectRuleError(() => playIt(state, choiceOf(cardId, scene.choice), scene), "INVALID_TARGET");
  });

  it.each(PLAYS.filter(({ cardId }) => !FOR_ALL.includes(cardId)))(
    "$name leaves a teammate alone",
    ({ cardId, scene }) => {
      const before = stage(cardId, [scene, { ally: scene.ally ?? {}, other: { team: 0 } }], scene.fused);
      const choice = choiceOf(cardId, scene.choice, cardId === "grandBall" ? { dance: [] } : {});
      const played = () => playIt(before, choice, scene).state;
      if (cardId === "forcedWaltz") return expectRuleError(played, "NOT_ENOUGH_CHARMED");
      const { hand, position, energy, skipTurns, burning, charm } = playerOf(before, "other");
      expect(playerOf(played(), "other")).toMatchObject({ hand, position, energy, skipTurns, burning, charm });
    },
  );

  // Unseen or armoured, their owner is out of the Spasm's reach.
  const forceable = PLAYS.filter(({ scene }) => scene.as !== "already unseen" && scene.as !== "in the Susanoo");
  it.each(forceable)("$name, forced off its owner's turn, gives no turn and leaves nothing hanging", ({ start }) => {
    const laid = start();
    const owner = me(laid);
    const swapped = withPlayers(laid, {
      me: {
        ability: "poisonedContract",
        hand: [card("cursedHandSpasm", "spasm")],
        energy: 10,
        position: 90,
        team: foe(laid).team,
      },
      foe: { ...owner, id: "foe", name: "foe", position: 6, hand: owner.hand.slice(0, 1) },
    });
    let { state } = play(swapped, "me", "spasm", { targetId: "foe" });
    expect(foe(state).hand.some(({ uid }) => uid === "it")).toBe(false);
    expect(state.bonusTurn).toBe(false);
    if (state.pendingRaid) state = botPlays(state, "foe");
    expect(botMove(state, state.players[state.currentPlayerIndex]?.id ?? "")).not.toBeNull();
  });

  it.each(PLAYS)("$name is within a bot's wits", ({ cardId, scene }) => {
    // The bot only ever aims at whoever is furthest ahead: that must be the foe.
    const behind: Scene = cardId === "polarityContamination" ? { other: { position: 4 } } : {};
    const alone: Scene = CARD_CATALOG[cardId].sacrifices ? {} : { me: { hand: [] } };
    const move = botMove(stage(cardId, [scene, behind, alone], scene.fused), "me");
    expect(move).toMatchObject({ type: "playCard", cardUid: "it" });
  });
});

function botPlays(state: GameState, playerId: string): GameState {
  const move = botMove(state, playerId);
  if (!move) throw new Error(`${playerId} has nothing to do`);
  return send(state, move).state;
}

const plays = (cardId: CardId, scene: Scene, choice: Options = {}, others: Record<string, Patch> = {}) =>
  playIt(withPlayers(stage(cardId, [scene]), others), choiceOf(cardId, choice));
/** Refused by the rules, not by a broken scene. */
const refuses = (cardId: CardId, scene: Scene, choice: Options = {}) =>
  expect(() => plays(cardId, scene, choice)).toThrow(GameRuleError);
const crystalAt7 = () => ({ crystals: [{ tile: 7, owner: "foe", roundsLeft: 3 }] });
const walls =
  (tile: number, owner: string): Scene["table"] =>
  ({ elementals }) => ({ elementals: { ...elementals, walls: [{ ...wall(tile), owner }] } });

/** Defects the cases above brought up, now fixed. */
const DEFECTS: Readonly<Record<string, () => void>> = {
  "windStep is thrown back by an ice crystal it walks into": () =>
    expect(me(plays("windStep", { table: crystalAt7 }).state).position).toBeLessThan(7),
  "windStep lets Auric surf the water it enters": () => {
    const flooded = () => ({ floodedTiles: [7, 8] });
    const { state } = plays("windStep", { table: flooded }, {}, { me: { ability: "abyssalDominion" } });
    expect(me(state).position).toBe(11);
  },
  "windStep stopped dead by a wall doesn't set off the tile stood on again": () =>
    expect(hasEvent(plays("windStep", { me: { position: 55 }, table: walls(56, "foe") }).events, "cardDrawn")).toBe(
      false,
    ),
  "catalyticStep is thrown back by an ice crystal on the way": () =>
    expect(me(plays("catalyticStep", { table: crystalAt7 }).state).position).toBeLessThan(7),
  "catalyticStep sets off a shadow trap on the way": () => {
    const table = () => ({ specters: [{ tile: 8, kind: "shadow" as const, owner: "foe" }] });
    expect(plays("catalyticStep", { table }).state.specters).toEqual([]);
  },
  "firmamentPortal doesn't land him in the snow covering a portal": () =>
    refuses("firmamentPortal", { table: () => ({ enchantedTiles: [{ tile: 40, owner: "foe" }] }) }),
  "riptideLash can't bind someone in another realm": () =>
    refuses("riptideLash", { foe: { position: HELL + 3 }, other: { position: 2 } }),
  "shootingStar goes for the Hollow Clone, not the Warden hidden behind it": () => {
    const hidden = { position: 12, ...ofMine("faceTheft", "warden", { clone: 9 }) };
    expect(me(plays("shootingStar", { foe: hidden }).state).position).toBe(9);
  },
  "enchantedKiss can't reach another realm": () => refuses("enchantedKiss", { foe: { position: HELL + 3 } }, AIMED),
  "scarletFever is spent on the Hollow Clone": () => {
    const hidden = { position: 40, ...ofMine("faceTheft", "warden", { clone: 30 }) };
    const { state } = plays("scarletFever", { foe: hidden, other: { position: 2 } });
    expect(foe(state).warden.clone).toBeNull();
    expect(foe(state).burning).toBe(0);
    expect(state.scarletFlames).toEqual([]);
  },
  "scarletFever can't find a Warden out of sight": () =>
    refuses("scarletFever", {
      foe: { position: 40, ...ofMine("faceTheft", "warden", { shadow: 2 }) },
      other: { team: 0 },
      me: { team: 0 },
    }),
  "goldenHourglass is refused with an extra turn already won": () =>
    refuses("goldenHourglass", { table: () => ({ bonusTurn: true }) }),
  "graveyardRaider is refused with every graveyard empty": () => refuses("graveyardRaider", {}),
  "graceFlight is refused with no heaven card in any hand": () => refuses("graceFlight", {}),
  "swiftPrayer is refused with the ability ready": () =>
    refuses("swiftPrayer", { me: { abilityCharge: abilityCycle("seraphielBlessing") } }),
  "darkRite is refused with the ability ready": () =>
    refuses("darkRite", { me: { abilityCharge: abilityCycle("hellsDrag") } }),
  "glacialPunch is refused with every rival in a realm": () => refuses("glacialPunch", ELSEWHERE),
  "tectonicFortification is refused with nowhere to raise a wall": () => refuses("tectonicFortification", ELSEWHERE),
  "bluff is refused on a hand already all bluffed": () =>
    refuses("bluff", { foe: { hand: [{ ...card("windStep"), bluffedBy: "me" }] } }, AIMED),
  "finalJudgment is refused on someone on her own tile": () =>
    refuses("finalJudgment", { foe: { position: 5 } }, AIMED),
  "cursedHandSpasm's forced card feeds the condenser too": () => {
    const { state } = plays("cursedHandSpasm", {}, AIMED, { other: { ability: "grandInversion" } });
    expect(playerOf(state, "other").alchemist.condensed).toBe(2);
  },
  "dataCollapse judged by Themis comes back doubled": () => {
    const themis: Patch = { ability: "silentVerdict", abilityCharge: abilityCycle("silentVerdict") };
    expect(me(plays("dataCollapse", { me: { position: 50 } }, AIMED, { foe: themis }).state).position).toBe(42);
  },
  "a bot aims at a rival in reach when the one furthest on is in a realm": () => {
    const state = stage("arcaneBlast", [{ me: { hand: [] }, foe: { position: HELL + 3 } }]);
    expect(botMove(state, "me")?.type).toBe("playCard");
  },
  "a bot turns its only wall into another element": () => {
    const state = stage("elementalExchange", [{ me: { hand: [] }, table: walls(80, "me") }]);
    expect(botMove(state, "me")?.type).toBe("playCard");
  },
  "a bot's tamperedClause adds clauses to its own prophecy": () => {
    const inked = withPlayers(stage("tamperedClause", [{ me: { hand: [] } }]), { me: { scribe: { ink: INK_MAX } } });
    const written = botPlays(inked, "me");
    expect(foe(written).prophecy?.clauses).toHaveLength(2);
    expect(foe(botPlays(written, "me")).prophecy?.clauses).toHaveLength(4);
  },
};

describe("once defects", () => {
  it.each(Object.entries(DEFECTS))("%s", (_, shows) => shows());
});
