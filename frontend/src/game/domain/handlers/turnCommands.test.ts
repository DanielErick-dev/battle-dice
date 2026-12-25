import { describe, expect, it } from "vitest";
import { eventsOfType, expectRuleError, newGame, playerOf, send } from "../testing";

const duo = () => newGame({ size: 30, effects: {} }, { p1: null, p2: null });

describe("running out of time", () => {
  it("ends the turn where it stands, and the next player is up", () => {
    const { state, events } = send(duo(), { type: "forfeitTurn", playerId: "p1" });
    expect(state.currentPlayerIndex).toBe(1);
    expect(playerOf(state, "p1").position).toBe(playerOf(duo(), "p1").position);
    expect(eventsOfType(events, "turnTimedOut")).toEqual([{ type: "turnTimedOut", playerId: "p1" }]);
  });

  it("loses an extra turn the turn had earned", () => {
    const { state } = send({ ...duo(), bonusTurn: true }, { type: "forfeitTurn", playerId: "p1" });
    expect(state.currentPlayerIndex).toBe(1);
  });

  it("is only for whoever's turn it is", () => {
    expectRuleError(() => send(duo(), { type: "forfeitTurn", playerId: "p2" }), "NOT_YOUR_TURN");
  });
});

describe("giving up", () => {
  it("ends the match at once for the opponent, even on their turn", () => {
    const { state, events } = send(duo(), { type: "giveUp", playerId: "p2" });
    expect(state).toMatchObject({ status: "finished", winnerId: "p1" });
    expect(events).toEqual([
      { type: "playerGaveUp", playerId: "p2" },
      { type: "playerWon", playerId: "p1" },
    ]);
  });

  it("leaves the win with whoever is furthest along", () => {
    const trio = newGame({ size: 30, effects: {} }, { p1: null, p2: null, p3: null });
    const players = trio.players.map((player) => (player.id === "p3" ? { ...player, position: 9 } : player));
    expect(send({ ...trio, players }, { type: "giveUp", playerId: "p1" }).state.winnerId).toBe("p3");
  });

  it("can't be done once the match is over, nor without an opponent", () => {
    const over = send(duo(), { type: "giveUp", playerId: "p1" }).state;
    expectRuleError(() => send(over, { type: "giveUp", playerId: "p2" }), "GAME_FINISHED");
    const solo = newGame({ size: 30, effects: {} }, { p1: null });
    expectRuleError(() => send(solo, { type: "giveUp", playerId: "p1" }), "UNKNOWN_PLAYER");
  });
});
