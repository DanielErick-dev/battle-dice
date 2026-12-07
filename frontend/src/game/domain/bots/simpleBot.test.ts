import { describe, expect, it } from "vitest";
import { applyCommand, createGame } from "../core/engine";
import { botMove } from "./simpleBot";
import { CLASSIC_BOARD } from "../board/presets";
import type { GameState } from "../core/state";
import { CARD_CATALOG, rarityLevel, type CardId } from "../cards/catalog";
import { newGame, playerOf, readyAbility, withPlayer, withPlayers } from "../testing";

const players = [
  { id: "a", name: "A", ability: "fourElements" as const },
  { id: "b", name: "B", ability: "arrowRain" as const },
  { id: "c", name: "C", ability: "theVoid" as const },
];

describe("simple bot", () => {
  it("only moves on its own turn", () => {
    const state = createGame({ size: 60, effects: {} }, players, { seed: 3 });
    expect(botMove(state, "b")).toBeNull();
    expect(botMove(state, "a")).not.toBeNull();
  });

  it("plays whole matches against itself without ever sending an illegal command", () => {
    for (const seed of [1, 2, 3]) {
      let state: GameState = createGame({ size: 60, effects: { 12: { kind: "trap", to: 5 } } }, players, {
        seed,
        chargedAbilities: true,
      });
      for (let move = 0; move < 2000 && state.status !== "finished"; move++) {
        const command = state.players.map((player) => botMove(state, player.id)).find((next) => next !== null);
        expect(command).toBeDefined();
        if (!command) break;
        state = applyCommand(state, command).state;
      }
      expect(state.status).toBe("finished");
    }
  });
});

describe("the bot with a Sealed Scroll in hand", () => {
  it("never tries to throw the scroll away when its hand overflows", () => {
    const state = createGame(CLASSIC_BOARD, [{ id: "bot", name: "Bot", ability: "doubleCast" }], { seed: 3 });
    const scroll = { uid: "s", cardId: "sealedScroll" as const, scroll: { owner: "x", genuine: false } };
    const pending: GameState = {
      ...state,
      players: state.players.map((player) => ({ ...player, hand: [scroll] })),
      pendingDiscard: {
        playerId: "bot",
        drawn: { uid: "d", cardId: "windStep" },
        queued: [],
        endsTurn: true,
        extraTurn: false,
      },
    };
    expect(botMove(pending, "bot")).toEqual({ type: "discardCard", playerId: "bot", cardUid: "d" });
  });
});

describe("the bot plays each kit for what it is", () => {
  const BOARD = { size: 80, effects: {} };

  it("raises its rarest discarded cards with Resurrection", () => {
    let state = readyAbility(newGame(BOARD, { necro: "resurrection", rival: null }), "necro");
    const discard = [
      { uid: "x1", cardId: "windStep" as const },
      { uid: "x2", cardId: rarest() },
    ];
    state = withPlayer(state, "necro", { hand: [], discard });
    const move = botMove(state, "necro");
    expect(move).toMatchObject({ type: "activateAbility", cardUids: expect.arrayContaining(["x2"]) });
  });

  it("looses the Arrow Rain at opponents in reach rather than at traps", () => {
    let state = readyAbility(newGame(BOARD, { archer: "arrowRain", rival: null }), "archer");
    state = withPlayers(state, { archer: { position: 10, hand: [] }, rival: { position: 13 } });
    expect(botMove(state, "archer")).toMatchObject({ type: "activateAbility", volley: "opponents" });
  });

  it("bends an element Tenzai hasn't got in his orbit yet", () => {
    let state = readyAbility(newGame(BOARD, { tenzai: "fourElements", rival: null }), "tenzai");
    const me = playerOf(state, "tenzai");
    state = withPlayer(state, "tenzai", { hand: [], tenzai: { ...me.tenzai, orbit: ["earth", "water"] } });
    const move = botMove(state, "tenzai");
    expect(move).toMatchObject({ type: "activateAbility" });
    expect(["fire", "wind"]).toContain((move as { element?: string }).element);
  });

  it("sets down what Zarek's Void holds ahead of the leader", () => {
    let state = newGame(BOARD, { zarek: "theVoid", rival: null });
    const me = playerOf(state, "zarek");
    state = withPlayers(state, {
      zarek: { position: 5, hand: [], zarek: { ...me.zarek, hold: [{ kind: "skipTurn" }] } },
      rival: { position: 20 },
    });
    const move = botMove(state, "zarek");
    expect(move).toMatchObject({ type: "placeVoid", index: 0 });
    expect((move as { tile: number }).tile).toBeGreaterThan(20);
  });
});

function rarest() {
  return (Object.keys(CARD_CATALOG) as CardId[])
    .filter((id) => !CARD_CATALOG[id].exclusive)
    .sort((a, b) => rarityLevel(b) - rarityLevel(a))[0]!;
}
