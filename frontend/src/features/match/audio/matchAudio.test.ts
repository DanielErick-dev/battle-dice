import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocalGameClient } from "@/game/application/localGameClient";
import { CLASSIC_BOARD } from "@/game/domain/board/presets";
import { loadedDice } from "@/game/domain/testing";
import { createGame } from "@/game/domain/core/engine";
import { MatchStore } from "../model/matchStore";
import { connectMatchAudio } from "./matchAudio";
import type { AbilityId } from "@/game/domain/abilities/ability";
import type { CardInstance } from "@/game/domain/core/state";
import type { MatchView } from "../model/matchView";
import type { TileEffectView } from "../model/matchView/effect";
import type { MatchSounds } from "./soundEffects";
import { BJORN_VOICES, CARD_VOICES, KAGE_VOICES, SERAPH_VOICES, SNOW_VOICES, WINTER_VOICES } from "./voices";

async function setup(rolls: number[], start = 1) {
  const game = createGame(CLASSIC_BOARD, [{ id: "p1", name: "Aria" }], { seed: 1 });
  const positioned = { ...game, players: game.players.map((player) => ({ ...player, position: start })) };
  const store = new MatchStore(new LocalGameClient(positioned, loadedDice(rolls)));
  await store.open();

  const played: string[] = [];
  const record = (name: keyof MatchSounds) => () => void played.push(name);
  const sounds: MatchSounds = {
    diceShake: record("diceShake"),
    diceLand: record("diceLand"),
    step: record("step"),
    leap: record("leap"),
    portal: record("portal"),
    trap: record("trap"),
    boost: record("boost"),
    bonus: record("bonus"),
    penalty: record("penalty"),
    powerUp: record("powerUp"),
    cardFlip: record("cardFlip"),
    realmGate: record("realmGate"),
    cardDraw: record("cardDraw"),
    cardCast: record("cardCast"),
    shieldBlock: record("shieldBlock"),
    thunder: record("thunder"),
    electricRush: record("electricRush"),
    arrowVolley: record("arrowVolley"),
    abilityVoice: record("abilityVoice"),
    voice: record("voice"),
    shove: record("shove"),
    hellGrasp: record("hellGrasp"),
    heldFrame: record("heldFrame"),
    fall: record("fall"),
    beast: record("beast"),
    morwen: record("morwen"),
    dead: record("dead"),
    win: record("win"),
  };
  connectMatchAudio(store, sounds);
  return { store, played };
}

describe("connectMatchAudio", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("plays dice, then the portal and its leap (footsteps come from the running figures)", async () => {
    const { store, played } = await setup([4]);

    store.rollDice();
    vi.runAllTimers();

    expect(played).toEqual(["diceShake", "portal", "leap"]);
  });

  it("charges up when a six is rolled", async () => {
    const { store, played } = await setup([6]);

    store.rollDice();
    vi.runAllTimers();

    expect(played.slice(0, 2)).toEqual(["diceShake", "powerUp"]);
  });

  it("plays the trap and the victory", async () => {
    const trap = await setup([1], 7);
    trap.store.rollDice();
    vi.runAllTimers();
    expect(trap.played).toContain("trap");

    const win = await setup([1], 19);
    win.store.rollDice();
    vi.runAllTimers();
    expect(win.played.at(-1)).toBe("win");
  });
});

describe("recorded lines", () => {
  async function voiced() {
    const { store } = await setup([1]);
    const base = store.getSnapshot()!;
    const lines: { src: string | readonly string[] }[] = [];
    const sounds = new Proxy({} as MatchSounds, {
      get: (_target, name) =>
        name === "voice" ? (line: { src: string | readonly string[] }) => void lines.push(line) : () => undefined,
    });
    let view: MatchView = base;
    const listeners = new Set<() => void>();
    connectMatchAudio(
      {
        subscribe: (listener) => (listeners.add(listener), () => listeners.delete(listener)),
        getSnapshot: () => view,
      },
      sounds,
    );
    const show = (next: MatchView) => {
      view = next;
      listeners.forEach((listener) => listener());
    };
    return { base, lines, show };
  }
  const bloom = (base: MatchView): TileEffectView => ({
    kind: "abilityUsed",
    playerId: base.players[0]!.id,
    from: 1,
    to: 1,
    ability: { id: "fairyBloom" },
  });

  it("gives the Fairy her freezing lines once her Eternal Winter reigns", async () => {
    const { base, lines, show } = await voiced();
    show({ ...base, effect: bloom(base) });
    expect(lines).toEqual([]);

    show({ ...base, winter: { owner: base.players[0]!.id, frontier: 1, iced: [] }, effect: bloom(base) });
    expect(lines).toEqual([WINTER_VOICES.freeze]);
  });

  it("says a card's line as it is cast", async () => {
    const { base, lines, show } = await voiced();
    const card = { uid: "c1", cardId: "absoluteZero" } as CardInstance;
    show({
      ...base,
      fx: { ...base.fx, cast: { id: 1, playerId: base.players[0]!.id, card, targetId: null, value: null } },
    });
    expect(lines).toEqual([CARD_VOICES.absoluteZero]);
  });
  it("cheers as the Fairy rides her own snow, and only her snow speaks", async () => {
    const { base, lines, show } = await voiced();
    const fairy = base.players[0]!;
    const landed = (ability: AbilityId): MatchView => ({
      ...base,
      players: [{ ...fairy, ability }],
      effect: { kind: "enchanted", playerId: fairy.id, from: 3, to: 3, enchanted: { owner: fairy.id, frozen: 0 } },
    });
    show(landed("theVoid"));
    expect(lines).toEqual([]);
    show(landed("fairyBloom"));
    expect(lines).toEqual([SNOW_VOICES.slide]);
  });

  it("crowns Seraphiel aloud leaving heaven, and lets the fall speak for the infernal crown", async () => {
    const { base, lines, show } = await voiced();
    const crown = (kind: "seraphic" | "infernal"): MatchView => ({
      ...base,
      effect: { kind: "crown", playerId: base.players[0]!.id, from: 1, to: 1, crown: kind },
    });
    show(crown("infernal"));
    expect(lines).toEqual([]);
    show(crown("seraphic"));
    expect(lines).toEqual([SERAPH_VOICES.crowned]);
  });

  it("lets only Bjorn gloat over a trample, not Akane in her Impetus", async () => {
    const { base, lines, show } = await voiced();
    const walker = base.players[0]!;
    const trampled = (ability: AbilityId): MatchView => ({
      ...base,
      players: [{ ...walker, ability }],
      fx: { ...base.fx, trample: { id: 1, by: walker.id, victim: "p2", tile: 2, phase: "flying" } },
      effect: { kind: "trampled", playerId: "p2", from: 2, to: 2 },
    });
    show(trampled("fireZone"));
    expect(lines).toEqual([]);
    show(trampled("untamed"));
    expect(lines).toEqual([BJORN_VOICES.trample]);
  });

  it("lets Kage speak over her own black flame, not over one Zarek set down", async () => {
    const { base, lines, show } = await voiced();
    const owner = base.players[0]!;
    const scorched = (ability: AbilityId): MatchView => ({
      ...base,
      players: [{ ...owner, ability }],
      effect: { kind: "flames", playerId: "p2", from: 2, to: 2, flames: { energyLost: 1, owner: owner.id } },
    });
    show(scorched("theVoid"));
    expect(lines).toEqual([]);
    show(scorched("ocularAwakening"));
    expect(lines).toEqual([KAGE_VOICES.scorched]);
  });

  it("has Kage name each jutsu once, and speak over her own gesture", async () => {
    const { base, lines, show } = await voiced();
    const owner = { ...base.players[0]!, ability: "ocularAwakening" as const };
    const kage = (fx: Partial<MatchView["fx"]>): MatchView => ({
      ...base,
      players: [owner],
      fx: { ...base.fx, ...fx },
    });
    show(kage({ conjuring: { id: 1, playerId: owner.id, clip: "summon" } }));
    show(kage({ conjuring: { id: 1, playerId: owner.id, clip: null } }));
    show(kage({ conjuring: { id: 2, playerId: owner.id, clip: "ignite" } }));
    expect(lines).toEqual([KAGE_VOICES.summon, KAGE_VOICES.ignite]);
    show(kage({ emotes: { [owner.id]: { id: 1, emote: "wave" } } }));
    show(kage({ emotes: { [owner.id]: { id: 2, emote: "signature" } } }));
    expect(lines.slice(2)).toEqual([KAGE_VOICES.gesture]);
  });
});
