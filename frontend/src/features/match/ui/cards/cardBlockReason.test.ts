import { describe, expect, it } from "vitest";
import { card, newGame, playerOf, withPlayer } from "@/game/domain/testing";
import type { GameState, Player } from "@/game/domain/types";
import { cardBlockReason, type CardPlayContext } from "./cardBlockReason";

function context(patch: Partial<Player>, overrides: Partial<CardPlayContext> = {}): CardPlayContext {
  const state: GameState = withPlayer(
    newGame({ size: 30, effects: {} }, { a: "doubleCast", b: "doubleCast" }),
    "a",
    patch,
  );
  return {
    table: state,
    player: playerOf(state, "a"),
    players: state.players,
    canPlay: true,
    cardsLeft: 1,
    ...overrides,
  };
}

describe("cardBlockReason", () => {
  it("lets a playable card through", () => {
    expect(cardBlockReason(context({ energy: 5 }), card("windStep"))).toBeNull();
  });

  it("says the turn's cards are spent before anything else", () => {
    expect(cardBlockReason(context({ energy: 0 }, { cardsLeft: 0, canPlay: false }), card("windStep"))).toBe(
      "Você já usou as cartas deste turno",
    );
    expect(cardBlockReason(context({ energy: 5 }, { canPlay: false }), card("windStep"))).toBe("Aguarde sua vez");
  });

  it("puts the domain's blocker into words", () => {
    expect(cardBlockReason(context({ energy: 0 }), card("windStep"))).toMatch(
      /^Energia insuficiente: precisa de \d+, você tem 0$/,
    );
  });
});
