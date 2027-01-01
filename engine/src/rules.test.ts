import { describe, expect, it } from "vitest";
import type { Omen } from "@/game/domain/characters/morwen/types";
import type { GameState } from "@/game/domain/types";
import { apply, BadRequest, botCommand, catalog, newMatch, statusOf, timeoutCommand } from "./rules";

const open = (characters = ["morwen", "archer"], seed = 7) => newMatch({ board: "training", characters, seed });

describe("engine service", () => {
  it("deals the same match for the same seed", () => {
    expect(open()).toEqual(open());
    expect(open(undefined, 8).state).not.toEqual(open().state);
  });

  it("deals a team match and tells the whole winning team", () => {
    const teams = [1, 1, 0, 0];
    const { state, players } = newMatch({
      board: "training",
      characters: ["morwen", "archer", "monk", "bjorn"],
      teams,
      seed: 7,
    });
    expect(players.map(({ character }) => character)).toEqual(["morwen", "archer", "monk", "bjorn"]);
    expect(state.players.map(({ team }) => team)).toEqual([1, 0, 1, 0]);
    const over: GameState = { ...state, status: "finished", winnerId: "p2:archer" };
    expect(statusOf(over).winnerIds.sort()).toEqual(["p1:morwen", "p2:archer"]);
    expect(() => newMatch({ board: "training", characters: ["morwen", "monk"], teams: [0, 0], seed: 7 })).toThrow(
      BadRequest,
    );
  });

  it("tells which level opens the locked characters", () => {
    expect(catalog().unlockLevels).toEqual({ alva: 5, seraphiel: 10 });
  });

  it("opens each deck's cards by its player's level", () => {
    const { state } = newMatch({ board: "training", characters: ["morwen", "monk"], levels: [1, 20], seed: 7 });
    const has = state.players.map(({ deck, hand }) =>
      [...deck, ...hand].some(({ cardId }) => cardId === "goldenHourglass"),
    );
    expect(has).toEqual([false, true]);
  });

  it("dresses whoever brought an outfit", () => {
    const { state } = newMatch({ board: "training", characters: ["morwen", "monk"], looks: [null, "jade"], seed: 7 });
    expect(state.players.map(({ look }) => look)).toEqual([undefined, "jade"]);
  });

  it("refuses a board or character it doesn't know", () => {
    expect(() => newMatch({ board: "nope", characters: ["morwen"], seed: 1 })).toThrow(BadRequest);
    expect(() => open(["nope"])).toThrow(BadRequest);
    expect(() => open([])).toThrow(BadRequest);
  });

  it("answers a rule refusal as data", () => {
    const { state, stats } = open();
    const command = { type: "rollDice", playerId: "p2:archer" } as const;
    expect(apply({ state, stats, command, viewers: [] })).toEqual({ ok: false, code: "NOT_YOUR_TURN" });
  });

  it("sends each viewer only their own hand and times the animation", () => {
    const { state, stats } = open();
    const command = { type: "rollDice", playerId: "p1:morwen" } as const;
    const result = apply({ state, stats, command, viewers: ["p1:morwen", null] });
    if (!result.ok) throw new Error(result.code);
    expect(result.animationMs).toBeGreaterThan(1000);
    const [mine, table] = result.views;
    const handOf = (view: GameState | undefined) => view?.players[0]?.hand;
    expect(handOf(mine?.state)).toEqual(result.state.players[0]?.hand);
    expect(handOf(table?.state)).not.toEqual(result.state.players[0]?.hand);
    expect(result.stats["p1:morwen"]?.rolls).toBe(1);
  });

  it("sends a screen shared by two seats the hands of both", () => {
    const { state, stats } = open();
    const command = { type: "rollDice", playerId: "p1:morwen" } as const;
    const both = ["p1:morwen", "p2:archer"];
    const result = apply({ state, stats, command, viewers: [both, []] });
    if (!result.ok) throw new Error(result.code);
    const [ours, table] = result.views;
    const hands = (players: GameState["players"] | undefined) => players?.map(({ hand }) => hand);
    expect(ours?.viewer).toEqual(both);
    expect(hands(ours?.state.players)).toEqual(hands(result.state.players));
    expect(hands(table?.state.players)).not.toEqual(hands(result.state.players));
  });

  it("forfeits the turn of whoever ran out of time", () => {
    expect(timeoutCommand(open().state)).toEqual({ type: "forfeitTurn", playerId: "p1:morwen" });
  });

  it.each(catalog().characters)("plays a whole match of bots with %s", (character) => {
    let { state, stats } = open([character, "morwen"], 11);
    for (let move = 0; move < 2000 && !statusOf(state).finished; move++) {
      const command = botCommand(state);
      if (!command) throw new Error("The bots got stuck");
      const result = apply({ state, stats, command, viewers: [] });
      if (!result.ok) throw new Error(`${command.type}: ${result.code}`);
      ({ state, stats } = result);
    }
    expect(statusOf(state)).toMatchObject({ finished: true, waitingFor: null });
    expect(botCommand(state)).toBeNull();
  });

  it("answers Morwen's questions when time runs out, never spending her doll", () => {
    const { state } = newMatch({ board: "training", characters: ["morwen", "archer"], seed: 7 });
    const playerId = "p1:morwen";
    const after = { endsTurn: true, extraTurn: false };
    const asking = (omen: Omen): GameState => ({ ...state, pendingOmen: { ...omen, ...after } });
    const doll = asking({ kind: "doll", playerId, tile: 3, harm: "trap", targetIds: ["p2:archer"] });
    expect(statusOf(doll).waitingFor).toBe(playerId);
    expect(timeoutCommand(doll)).toEqual({ type: "answerOmen", playerId });
    const douse = asking({ kind: "douse", playerId, beastIds: ["a"], cost: 6 });
    expect(timeoutCommand(douse)).toEqual({ type: "answerOmen", playerId });
    expect(timeoutCommand(asking({ kind: "dice", playerId, dice: [2, 5] }))).toMatchObject({ value: 5 });
    expect(timeoutCommand(asking({ kind: "farewell", playerId, beastIds: ["a", "b"] }))).toMatchObject({
      beastId: "a",
    });
    const toll = asking({ kind: "toll", playerId: "p2:archer", beastId: "a", rest: 2, cost: 3 });
    expect(timeoutCommand(toll)).toMatchObject({ type: "answerOmen", playerId: "p2:archer" });
  });
});
