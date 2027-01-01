import { describe, expect, it } from "vitest";
import { linkRift, type BoardDefinition } from "../../board/board";
import type { GameState, Player } from "../../core/state";
import {
  activate,
  card,
  eventsOfType,
  expectRuleError,
  hasEvent,
  newGame,
  onTurnOf,
  play,
  playerOf,
  readyAbility,
  roll,
  send,
  withPlayers,
  withTileEffect,
} from "../../testing";
import type { Frog } from "../morwen/types";
import { openRift } from "../zarek/rifts";
import { COLOSSUS_ROUNDS, NIGHT_ROUNDS } from "./cards";
import { DEAD_STEP, MAX_DEAD, MAX_SOULS, NIGHT_STEP, REBIRTH_REACH } from "./dead";
import { PLAGUE_ROUNDS } from "./falls";
import { NO_NECROMANCER, type Soul, type Undead } from "./types";

/** Hell's track is 101–118, in at 44 and out at 52. */
const BOARD: BoardDefinition = {
  size: 100,
  effects: {
    12: { kind: "trap", to: 8 },
    16: { kind: "skipTurn" },
    44: { kind: "portal", to: 52, realm: "infernal" },
    60: { kind: "trap", to: 54, curse: "drain" },
  },
};

type Patches = Record<string, Partial<Player>>;
type Table = Partial<Pick<GameState, "souls" | "dead" | "hiddenTraps" | "destroyedTraps" | "scarletFlames">>;

const SPOTS: Patches = { necro: { position: 30 }, ana: { position: 50 }, bia: { position: 20 } };

function table(patches: Patches = {}, laid: Table = {}, others: Record<string, number | null> = {}): GameState {
  const start = newGame(BOARD, { necro: "raiseDead", ana: null, bia: null });
  const seated = withPlayers(
    { ...start, hiddenTraps: [], ...laid },
    Object.fromEntries(
      start.players.map(({ id }) => [
        id,
        { hand: [], energy: 10, team: others[id] ?? null, ...SPOTS[id], ...patches[id] },
      ]),
    ),
  );
  return readyAbility(seated, "necro");
}

const bones = (tile: number, id = `dead${tile}`): Undead => ({ id, owner: "necro", tile, of: "ana" });
const soul = (tile: number): Soul => ({ tile, of: "ana" });
const sick = (rounds = PLAGUE_ROUNDS) => ({ plague: { by: "necro", rounds } });
const holding = (cardId: Parameters<typeof card>[0], ...rest: Parameters<typeof card>[0][]) => ({
  hand: [cardId, ...rest].map((id) => card(id)),
});
const at = (state: GameState, id: string) => playerOf(state, id).position;
/** Rolls once for everyone until it is `id`'s turn again. */
function round(state: GameState, id: string, die = 1): GameState {
  let next = state;
  do next = roll(next, next.players[next.currentPlayerIndex]!.id, die).state;
  while (next.players[next.currentPlayerIndex]!.id !== id);
  return next;
}

describe("Wandering Souls", () => {
  it("a rival in a trap leaves one on it", () => {
    const { state, events } = roll(onTurnOf(table({ ana: { position: 10 } }), "ana"), "ana", 2);
    expect(at(state, "ana")).toBe(8);
    expect(state.souls).toEqual([{ tile: 12, of: "ana" }]);
    expect(events).toContainEqual({ type: "soulReleased", playerId: "ana", tile: 12 });
  });

  it("so does one pushed back, where they land, and one who loses a turn", () => {
    const pushed = play(table({ necro: holding("arcaneBlast") }), "necro", "test:arcaneBlast", { targetId: "ana" });
    expect(pushed.state.souls).toEqual([{ tile: 43, of: "ana" }]);
    expect(roll(onTurnOf(table({ ana: { position: 15 } }), "ana"), "ana", 1).state.souls).toEqual([
      { tile: 16, of: "ana" },
    ]);
  });

  it("so does one trampled by Bjorn, or frozen by the Fairy", () => {
    const charge = onTurnOf(table({ bia: { ability: "untamed", position: 48 } }), "bia");
    const trampled = roll(charge, "bia", 4).state;
    expect(trampled.souls).toEqual([{ tile: at(trampled, "ana"), of: "ana" }]);
    const cold = onTurnOf(table({ bia: { ability: "fairyBloom", ...holding("absoluteZero") } }), "bia");
    const frozen = play(cold, "bia", "test:absoluteZero").state;
    expect(frozen.souls).toEqual([{ tile: 50, of: "ana" }]);
  });

  it("and one gone down to hell, at the gate", () => {
    const { state } = roll(onTurnOf(table({ ana: { position: 43 } }), "ana"), "ana", 1);
    expect(state.souls).toEqual([{ tile: 44, of: "ana" }]);
  });

  it("a second on the same tile drifts beside it, and the oldest go past the limit", () => {
    const crowded = Array.from({ length: MAX_SOULS }, (_, index) => soul(70 + index));
    const fall = (souls: Soul[]) =>
      roll(onTurnOf(table({ ana: { position: 10 } }, { souls }), "ana"), "ana", 2).state.souls;
    expect(fall([soul(12)])).toEqual([soul(12), soul(11)]);
    expect(fall(crowded)).toHaveLength(MAX_SOULS);
    expect(fall(crowded)).not.toContainEqual(soul(70));
  });

  it("nothing of his own, of his teammate's, or with no Necromancer at the table", () => {
    const own = roll(table({ necro: { position: 10 } }), "necro", 2).state;
    expect(own.souls).toEqual([]);
    const teams = { necro: 0, ana: 0, bia: 1 };
    expect(roll(onTurnOf(table({ ana: { position: 10 } }, {}, teams), "ana"), "ana", 2).state.souls).toEqual([]);
    expect(
      roll(onTurnOf(table({ ana: { position: 10 }, necro: { ability: null } }), "ana"), "ana", 2).state.souls,
    ).toEqual([]);
  });
});

describe("Raise the Dead", () => {
  it("every soul gets up where it lay, and one more at his feet", () => {
    const { state, events } = activate(table({}, { souls: [soul(40), soul(12)] }), "necro");
    expect(state.souls).toEqual([]);
    expect(state.dead.map(({ tile, owner }) => [tile, owner])).toEqual([
      [40, "necro"],
      [12, "necro"],
      [30, "necro"],
    ]);
    expect(eventsOfType(events, "deadRaised")[0]?.dead).toEqual(state.dead);
  });

  it("past the limit those furthest behind are dust", () => {
    const souls = Array.from({ length: MAX_DEAD }, (_, index) => soul(40 + index));
    const { state, events } = activate(table({}, { souls }), "necro");
    expect(state.dead).toHaveLength(MAX_DEAD);
    expect(state.dead.some(({ tile }) => tile === 30)).toBe(false);
    expect(hasEvent(events, "deadCrumbled")).toBe(true);
  });

  it("from inside a realm it needs a soul out on the board", () => {
    const below = { necro: { position: 105, realmEntry: { portal: 44, exit: 52 } } };
    expectRuleError(() => activate(table(below), "necro"), "NO_SOULS");
    expect(activate(table(below, { souls: [soul(40)] }), "necro").state.dead).toHaveLength(1);
  });

  it("they walk as his turn starts, and turn to dust at the finish", () => {
    const after = round(table({}, { dead: [bones(33), bones(98)] }), "necro");
    expect(after.dead.map(({ tile }) => tile)).toEqual([33 + DEAD_STEP]);
  });
});

describe("the duel", () => {
  const meet = (seed: number) => {
    const state = { ...table({}, { dead: [bones(52)] }), rng: { seed, counter: 0 } };
    return roll(onTurnOf(state, "ana"), "ana", 2);
  };
  const fights = Array.from({ length: 60 }, (_, seed) => meet(seed));
  const diceOf = ({ events }: ReturnType<typeof meet>) => eventsOfType(events, "deadDuel")[0]!.dice;

  it("the higher die breaks the skeleton; a tie or less and they come out sick", () => {
    for (const fight of fights) {
      const [theirs, its] = diceOf(fight);
      const broke = theirs > its;
      expect(fight.state.dead).toHaveLength(broke ? 0 : 1);
      // The turn they caught it in already counts.
      expect(playerOf(fight.state, "ana").plague).toEqual(broke ? null : { by: "necro", rounds: PLAGUE_ROUNDS - 1 });
    }
    expect(fights.some((fight) => diceOf(fight)[0] === diceOf(fight)[1])).toBe(true);
  });

  it("only whoever stops there: walking past, his teammates and the protected are let be", () => {
    const past = roll(onTurnOf(table({}, { dead: [bones(52)] }), "ana"), "ana", 3);
    const friend = roll(onTurnOf(table({}, { dead: [bones(52)] }, { necro: 0, ana: 0, bia: 1 }), "ana"), "ana", 2);
    const armoured = roll(onTurnOf(table({ ana: { spectralArmour: 2 } }, { dead: [bones(52)] }), "ana"), "ana", 2);
    for (const { events } of [past, friend, armoured]) expect(hasEvent(events, "deadDuel")).toBe(false);
  });

  it("nor does anyone carried onto one: pushed, thrown back or swapped", () => {
    const pushed = table({ necro: holding("arcaneBlast"), ana: { position: 50 } }, { dead: [bones(43)] });
    const after = play(pushed, "necro", "test:arcaneBlast", { targetId: "ana" });
    expect(at(after.state, "ana")).toBe(43);
    const thrown = roll(onTurnOf(table({ ana: { position: 58 } }, { dead: [bones(54)] }), "ana"), "ana", 2);
    expect(at(thrown.state, "ana")).toBe(54);
    for (const { events } of [after, thrown]) expect(hasEvent(events, "deadDuel")).toBe(false);
  });
});

describe("the Plague", () => {
  it("leaves a soul wherever its carrier stops, for as long as it lasts", () => {
    let state = onTurnOf(table({ ana: sick(2) }), "ana");
    state = roll(state, "ana", 3).state;
    expect(state.souls).toEqual([{ tile: 53, of: "ana" }]);
    state = roll(onTurnOf(state, "ana"), "ana", 2).state;
    expect(state.souls.map(({ tile }) => tile)).toEqual([53, 55]);
    expect(playerOf(state, "ana").plague).toBeNull();
  });

  it("jumps to the first rival of his walked past, with the turns it had left", () => {
    const { state, events } = roll(onTurnOf(table({ bia: { position: 48, ...sick(3) } }), "bia"), "bia", 5);
    expect(playerOf(state, "bia").plague).toBeNull();
    expect(playerOf(state, "ana").plague).toEqual({ by: "necro", rounds: 3 });
    expect(eventsOfType(events, "plagueCaught")).toEqual([
      { type: "plagueCaught", playerId: "ana", by: "necro", rounds: 3, from: "bia" },
    ]);
  });

  it("never to him", () => {
    const { state } = roll(onTurnOf(table({ bia: { position: 28, ...sick(3) } }), "bia"), "bia", 5);
    expect(playerOf(state, "necro").plague).toBeNull();
    expect(playerOf(state, "bia").plague).toEqual({ by: "necro", rounds: 2 });
  });
});

describe("his spare bodies", () => {
  const trapped = (dead: Undead[], position = 10) => roll(table({ necro: { position } }, { dead }), "necro", 2);

  it("sent back, he wakes in the nearest of them, even one ahead", () => {
    const { state, events } = trapped([bones(20), bones(28)]);
    expect(at(state, "necro")).toBe(20);
    expect(state.dead.map(({ id }) => id)).toEqual(["dead28"]);
    expect(events).toContainEqual({ type: "necromancerReborn", playerId: "necro", deadId: "dead20", from: 8, to: 20 });
  });

  it("not further off than his reach, nor worse off than the fall left him", () => {
    expect(at(trapped([bones(12 + REBIRTH_REACH + 1)]).state, "necro")).toBe(8);
    expect(at(trapped([bones(5)]).state, "necro")).toBe(8);
    expect(at(trapped([bones(9)]).state, "necro")).toBe(9);
  });

  it("out of hell, and out of a rival's push", () => {
    expect(at(trapped([bones(40)], 42).state, "necro")).toBe(40);
    const hit = onTurnOf(table({ ana: holding("arcaneBlast") }, { dead: [bones(36)] }), "ana");
    expect(at(play(hit, "ana", "test:arcaneBlast", { targetId: "necro" }).state, "necro")).toBe(36);
  });

  it("out from under Bjorn's trample", () => {
    const charge = onTurnOf(table({ ana: { ability: "untamed", position: 28 } }, { dead: [bones(29)] }), "ana");
    const { state, events } = roll(charge, "ana", 4);
    expect(hasEvent(events, "necromancerReborn")).toBe(true);
    expect(at(state, "necro")).toBe(29);
  });

  it("the tile he wakes on does nothing", () => {
    const { state } = trapped([bones(16)]);
    expect([at(state, "necro"), playerOf(state, "necro").skipTurns]).toEqual([16, 0]);
  });
});

describe("Plague Breath", () => {
  const breath = (ana: number) => table({ necro: holding("plagueBreath"), ana: { position: ana } });

  it("infects a rival within ten tiles", () => {
    const { state } = play(breath(40), "necro", "test:plagueBreath", { targetId: "ana" });
    expect(playerOf(state, "ana").plague).toEqual({ by: "necro", rounds: PLAGUE_ROUNDS });
  });

  it("and nobody further", () => {
    expectRuleError(() => play(breath(41), "necro", "test:plagueBreath", { targetId: "ana" }), "INVALID_TARGET");
    const alone = withPlayers(breath(41), { bia: { position: 19 } });
    expectRuleError(() => play(alone, "necro", "test:plagueBreath", { targetId: "ana" }), "NO_TARGET_NEAR");
  });
});

describe("Body Swap", () => {
  const swap = (dead: Undead[], beastId: string) =>
    play(table({ necro: holding("bodySwap") }, { dead }), "necro", "test:bodySwap", { beastId });

  it("he wakes in the one picked and his old body stays behind, one of the dead", () => {
    const { state } = swap([bones(45), bones(20)], "dead45");
    expect(at(state, "necro")).toBe(45);
    expect(state.dead.find(({ id }) => id === "dead45")).toEqual({
      id: "dead45",
      owner: "necro",
      tile: 30,
      of: "necro",
    });
  });

  it("only within reach", () => {
    expectRuleError(() => swap([bones(51)], "dead51"), "NO_BODY_NEAR");
    expectRuleError(() => swap([bones(51), bones(45)], "dead51"), "INVALID_BODY");
  });
});

describe("Hands from the Grave", () => {
  const grave = (patches: Patches = {}, laid: Table = {}) =>
    play(table({ necro: holding("graveHands"), ...patches }, laid), "necro", "test:graveHands");

  it("pulls each rival to the trap ahead, else the one behind, and each leaves a soul", () => {
    const { state, events } = grave({ ana: { position: 50 }, bia: { position: 70 } });
    // From 50 to the trap on 60, which would leave her on 54: she gains nothing by it.
    expect(at(state, "ana")).toBe(50);
    expect(at(state, "bia")).toBe(54);
    expect(state.souls.map(({ of }) => of)).toEqual(["ana", "bia"]);
    expect(eventsOfType(events, "trapTriggered").map(({ from, to }) => [from, to])).toEqual([
      [60, 50],
      [60, 54],
    ]);
  });

  it("a shield is spent in its place; the armoured and those in a realm are let be", () => {
    const { state } = grave({
      ana: { shielded: true },
      bia: { position: 105, realmEntry: { portal: 44, exit: 52 } },
    });
    expect([at(state, "ana"), playerOf(state, "ana").shielded, playerOf(state, "ana").energy]).toEqual([50, false, 10]);
    expect(at(state, "bia")).toBe(105);
    expect(state.souls).toEqual([]);
    expect(at(grave({ ana: { spectralArmour: 1 } }).state, "ana")).toBe(50);
  });

  it("Vinicius hoes the trap out and stays where he was", () => {
    const { state } = grave({ ana: { ability: "weeding" } });
    expect(at(state, "ana")).toBe(50);
    expect(state.destroyedTraps).toContain(60);
  });

  it("a rift on the way is one tile more, and never catches the one who opened it", () => {
    const start = table({ necro: holding("graveHands"), ana: { ability: "theVoid" } });
    const rift = openRift(start.board, 52, "ana", { kind: "trap", back: 4 }, false);
    const { state, events } = play({ ...start, board: linkRift(start.board, rift) }, "necro", "test:graveHands");
    const [dragged] = eventsOfType(events, "graveHandsRose");
    expect(dragged?.dragged.find(({ playerId }) => playerId === "ana")?.path).toEqual([
      51,
      52,
      rift.id,
      ...[53, 54, 55, 56, 57, 58, 59, 60],
    ]);
    expect(at(state, "ana")).toBe(50);
  });

  it("a trap under Akane's fire is out of reach", () => {
    const fire = { tile: 60, owner: "bia", turnsLeft: 2 };
    const { events } = grave({}, { scarletFlames: [fire] });
    const [rose] = eventsOfType(events, "graveHandsRose");
    expect(rose?.dragged.map(({ path }) => path.at(-1))).toEqual([12, 12]);
  });

  it("needs a trap left on the board", () => {
    expectRuleError(() => grave({}, { destroyedTraps: [12, 60] }), "NO_TRAP_TO_PULL_TO");
  });
});

describe("Bone Colossus", () => {
  const three = [bones(28), bones(33), bones(29), bones(60)];
  const rise = (dead = three, patch: Partial<Player> = {}) =>
    play(table({ necro: { ...holding("boneColossus"), ...patch } }, { dead }), "necro", "test:boneColossus").state;

  it("is made of the three nearest him and carries him past every bad tile", () => {
    const state = rise(three, { position: 10 });
    expect(state.dead.map(({ id }) => id)).toEqual(["dead60"]);
    const { state: after, events } = roll(state, "necro", 2);
    expect(at(after, "necro")).toBe(12);
    expect(events).toContainEqual({
      type: "trapBlocked",
      playerId: "necro",
      tile: 12,
      ward: "colossus",
      hidden: false,
    });
  });

  it("nothing lying on the ground gets at him, whoever put it there", () => {
    const up = { necro: { position: 10, necromancer: { colossus: 2, night: 0 } }, bia: { position: 90 } };
    const stops = (patch: Partial<GameState>, tile = 11) => {
      const state = { ...withPlayers(table(up), { necro: { position: tile - 1 } }), ...patch };
      const { state: after, events } = roll(state, "necro", 1);
      const { position, energy, skipTurns, burning, soakedBy, hand } = playerOf(after, "necro");
      expect({ tile, position, skipTurns, burning, soakedBy, hand }).toEqual({
        tile,
        position: tile,
        skipTurns: 0,
        burning: 0,
        soakedBy: null,
        hand: [],
      });
      expect(energy).toBeGreaterThanOrEqual(10);
      return eventsOfType(events, "trapBlocked").map(({ ward }) => ward);
    };
    const { board } = table();
    const on = (tile: number) => ({ tile, owner: "ana" });
    expect(stops({ blackFlames: [{ ...on(11), turnsLeft: 3, burnsLeft: 2 }] })).toEqual(["colossus"]);
    expect(stops({ scarletFlames: [{ ...on(11), turnsLeft: 3 }] })).toEqual(["colossus"]);
    expect(stops({ enchantedTiles: [on(11)] })).toEqual(["colossus"]);
    expect(stops({ seals: [{ ...on(11), kind: "flesh" }] })).toEqual(["colossus"]);
    expect(stops({ voidScars: [{ ...on(11), harm: { kind: "trap", back: 4 }, doubled: false }] })).toEqual([
      "colossus",
    ]);
    expect(stops({ specters: [{ ...on(11), kind: "eclipse" }] })).toEqual(["colossus"]);
    expect(stops({}, 44)).toEqual(["colossus"]);
    expect(stops({ hellGates: [on(11)] })).toEqual([]);

    const inversion = { owner: "ana", turnsLeft: 2 };
    const gift = withTileEffect({ ...table(), board }, 11, { kind: "advance", to: 15 });
    expect(stops({ board: gift.board, inversion })).toEqual(["colossus"]);
    const heaven = withTileEffect({ ...table(), board }, 11, { kind: "portal", to: 20, realm: "celestial" });
    expect(stops({ board: heaven.board, inversion })).toEqual(["colossus"]);

    const auric = { ana: { ability: "abyssalDominion" as const } };
    expect(stops({ floodedTiles: [11], players: withPlayers(table(up), auric).players })).toEqual([]);
  });

  it("walks over frogs and crystals, but a wall still stops him", () => {
    const up = { necro: { position: 10, necromancer: { colossus: 2, night: 0 } } };
    const frog: Frog = {
      id: "frog",
      kind: "frog",
      owner: "ana",
      form: "grown",
      tile: 11,
      roundsLeft: 4,
      eaten: [],
      alight: null,
    };
    const crystals = [{ tile: 13, owner: "ana", roundsLeft: 3 }];
    expect(at(roll({ ...table(up), beasts: [frog], crystals }, "necro", 5).state, "necro")).toBe(15);
    const start = table(up);
    const walls = [{ tile: 13, owner: "ana", hp: 9, maxHp: 9 }];
    expect(at(roll({ ...start, elementals: { ...start.elementals, walls } }, "necro", 5).state, "necro")).toBe(12);
  });

  it("comes apart when its rounds are up", () => {
    let state = rise();
    for (let turn = 0; turn < COLOSSUS_ROUNDS; turn++) {
      expect(playerOf(state, "necro").necromancer.colossus).toBe(COLOSSUS_ROUNDS - turn);
      state = round(state, "necro");
    }
    expect(playerOf(state, "necro").necromancer).toEqual(NO_NECROMANCER);
  });

  it("needs three, and not one already up", () => {
    expectRuleError(() => rise([bones(28), bones(33)]), "NOT_ENOUGH_DEAD");
    expectRuleError(() => rise(three, { necromancer: { colossus: 1, night: 0 } }), "COLOSSUS_ALREADY_UP");
  });
});

describe("Night of the Dead", () => {
  const night = (dead: Undead[]) =>
    play(table({ necro: holding("nightOfTheDead", "windStep") }, { dead }), "necro", "test:nightOfTheDead", {
      sacrificeUids: ["test:windStep"],
    }).state;

  it("the horde runs for three rounds and he gets up in whichever is furthest along", () => {
    let state = night([bones(40), bones(26)]);
    for (let turn = 1; turn <= NIGHT_ROUNDS; turn++) state = round(state, "necro");
    expect(at(state, "necro")).toBe(40 + NIGHT_ROUNDS * NIGHT_STEP);
    expect(state.dead.map(({ tile }) => tile)).toEqual([26 + NIGHT_ROUNDS * NIGHT_STEP]);
    expect(playerOf(state, "necro").necromancer.night).toBe(0);
  });

  it("with none of them ahead he stays in the body he has", () => {
    let state = night([bones(2)]);
    for (let turn = 1; turn <= NIGHT_ROUNDS; turn++) state = round(state, "necro");
    expect(at(state, "necro")).toBe(30 + NIGHT_ROUNDS);
  });

  it("needs someone to run", () => {
    expectRuleError(() => night([]), "NO_DEAD");
  });
});

it("nothing in his kit is a secret: a forfeited turn still marches them", () => {
  const state = send(table({}, { dead: [bones(33)] }), { type: "forfeitTurn", playerId: "necro" }).state;
  expect(round(state, "necro").dead[0]?.tile).toBe(33 + DEAD_STEP);
});
