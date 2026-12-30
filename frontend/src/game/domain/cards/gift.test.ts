import { describe, expect, it } from "vitest";
import { CLASSIC_BOARD } from "../board/presets";
import { createGame } from "../core/engine";
import { projectEvents } from "../core/projection";
import {
  card,
  copies,
  eventsOfType,
  expectRuleError,
  onTurnOf,
  playerOf,
  send,
  withPlayer,
  withPlayers,
} from "../testing";
import type { AbilityId } from "../abilities/ability";
import type { GameState } from "../core/state";
import { GIFT_ENERGY } from "./gift";
import { HAND_LIMIT } from "./hand";

/** Two duos seated a1 b1 a2 b2; a1 holds a Wind Step and an empty-handed a2 waits for it. */
function table(allyAbility: AbilityId | null = null): GameState {
  const seat = (id: string, team: number, ability: AbilityId | null = null) => ({ id, name: id, ability, team });
  const seats = [seat("a1", 0), seat("a2", 0, allyAbility), seat("b1", 1), seat("b2", 1)];
  return withPlayers(createGame(CLASSIC_BOARD, seats, { seed: 7 }), {
    a1: { hand: [card("windStep", "gift"), card("luckyCharm", "other")], energy: 3 },
    a2: { hand: [] },
  });
}

const give = (state: GameState, cardUid = "gift", targetId = "a2", playerId = "a1") =>
  send(state, { type: "giveCard", playerId, targetId, cardUid });

describe("passing a card to a teammate", () => {
  it("costs energy and moves that very card, without using the turn's card", () => {
    const { state, events } = give(table());
    expect(playerOf(state, "a1")).toMatchObject({ energy: 3 - GIFT_ENERGY, hand: [{ uid: "other" }] });
    expect(playerOf(state, "a2").hand).toEqual([card("windStep", "gift")]);
    expect(eventsOfType(events, "cardGiven")).toHaveLength(1);
    expect(state.cardsPlayedThisTurn).toEqual(table().cardsPlayedThisTurn);
    expect(state.currentPlayerIndex).toBe(table().currentPlayerIndex);
  });

  it("happens once a turn, and again on the next one", () => {
    const { state } = give(table());
    expectRuleError(() => give(state, "other"), "CARD_ALREADY_GIVEN");
    const passed = send(state, { type: "forfeitTurn", playerId: "a1" }).state;
    expect(give(onTurnOf(passed, "a1"), "other").events[0]?.type).toBe("cardGiven");
  });

  it("is only for teammates, on your own turn", () => {
    expectRuleError(() => give(table(), "gift", "b1"), "NO_ALLY");
    expectRuleError(() => give(table(), "gift", "a1"), "NO_ALLY");
    expectRuleError(() => give(table(), "nothing"), "UNKNOWN_CARD");
    expectRuleError(() => give(onTurnOf(table(), "b1")), "NOT_YOUR_TURN");
  });

  it("needs the energy and room in the teammate's hand", () => {
    expectRuleError(() => give(withPlayer(table(), "a1", { energy: 0 })), "NOT_ENOUGH_ENERGY");
    const full = withPlayer(table(), "a2", { hand: copies("windStep", HAND_LIMIT, "h") });
    expectRuleError(() => give(full), "ALLY_HAND_FULL");
  });

  it("never passes a sealed scroll", () => {
    const scroll = { ...card("windStep", "gift"), scroll: { owner: "b1", genuine: true } };
    expectRuleError(() => give(withPlayer(table(), "a1", { hand: [scroll] })), "SEALED_SCROLL");
  });

  it("passes an exclusive card only to that same character", () => {
    const holding = (ability: AbilityId | null) =>
      withPlayer(table(ability), "a1", { hand: [card("blindJustice", "gift")] });
    expectRuleError(() => give(holding(null)), "NOT_YOUR_CARD");
    expect(playerOf(give(holding("silentVerdict")).state, "a2").hand).toHaveLength(1);
  });

  it("shows which card only to the two of them", () => {
    const { state, events } = give(table());
    const seen = (viewer: string | null | string[]) => JSON.stringify(projectEvents(events, viewer, state));
    for (const viewer of ["a1", "a2", ["b1", "a2"]]) expect(seen(viewer)).toContain("windStep");
    for (const viewer of ["b1", null, ["b1", "b2"]]) {
      expect(seen(viewer)).toContain("cardGiven");
      expect(seen(viewer)).not.toContain("windStep");
    }
  });
});
