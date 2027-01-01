import { describe, expect, it } from "vitest";
import { createGame } from "./engine";
import { alliesOf, alternateTeams, isRival, rivalsOf, validTeams } from "./teams";
import { CLASSIC_BOARD } from "../board/presets";
import { standingsOf } from "../stats/standings";
import {
  card,
  play,
  playerOf,
  readyAbility,
  activate,
  roll,
  send,
  withPlayer,
  withPlayers,
  withTileEffect,
} from "../testing";
import type { AbilityId } from "../abilities/ability";
import type { GameState } from "./state";

/** Two duos, seated a1 b1 a2 b2. */
function duos(abilities: Partial<Record<string, AbilityId>> = {}): GameState {
  const seat = (id: string, team: number) => ({ id, name: id, ability: abilities[id] ?? null, team });
  return createGame(CLASSIC_BOARD, [seat("a1", 0), seat("a2", 0), seat("b1", 1), seat("b2", 1)], { seed: 7 });
}

const ids = (players: readonly { id: string }[]) => players.map(({ id }) => id);

describe("teams", () => {
  it("splits the table into rivals and allies", () => {
    const { players } = duos();
    expect(ids(rivalsOf(players, "a1"))).toEqual(["b1", "b2"]);
    expect(ids(alliesOf(players, "a1"))).toEqual(["a2"]);
    expect(isRival(players, "a1", "a1")).toBe(false);
  });

  it("without teams, everyone else is a rival, in matches saved before teams too", () => {
    const old = [{ id: "x" }, { id: "y" }] as unknown as { id: string; team: number | null }[];
    expect(ids(rivalsOf(old, "x"))).toEqual(["y"]);
    expect(alliesOf(old, "x")).toEqual([]);
  });

  it("only takes two or more whole teams of 2 or 3", () => {
    expect(validTeams([null, null, null])).toBe(true);
    expect(validTeams([0, 0, 1, 1])).toBe(true);
    expect(validTeams([0, 1, 2, 0, 1, 2])).toBe(true);
    expect(validTeams([0, 0, 1])).toBe(false);
    expect(validTeams([0, 0, 0, 0])).toBe(false);
    expect(validTeams([0, 0, 1, null])).toBe(false);
    expect(validTeams([0, 1])).toBe(false);
    expect(() =>
      createGame(
        CLASSIC_BOARD,
        [
          { id: "x", name: "x", team: 0 },
          { id: "y", name: "y", team: 0 },
        ],
        { seed: 1 },
      ),
    ).toThrow("Teams must be");
  });

  it("alternates the teams' seats, and doing it again changes nothing", () => {
    const once = duos().players;
    expect(ids(once)).toEqual(["a1", "b1", "a2", "b2"]);
    expect(ids(alternateTeams(once))).toEqual(ids(once));
  });

  it("deals the cards for teammates only in team matches", () => {
    const all = (state: GameState) =>
      state.players.flatMap(({ hand, deck }) => [...hand, ...deck]).map((c) => c.cardId);
    expect(all(duos())).toContain("friendlyShove");
    const solo = createGame(
      CLASSIC_BOARD,
      [
        { id: "x", name: "x" },
        { id: "y", name: "y" },
      ],
      { seed: 1 },
    );
    expect(all(solo)).not.toContain("friendlyShove");
  });
});

describe("no friendly fire", () => {
  it("an attack can't be aimed at a teammate", () => {
    const state = withPlayer(duos(), "a1", { hand: [card("arcaneBlast")], energy: 10 });
    expect(() => play(state, "a1", "test:arcaneBlast", { targetId: "a2" })).toThrow("INVALID_TARGET");
    expect(playerOf(play(state, "a1", "test:arcaneBlast", { targetId: "b1" }).state, "a1").energy).toBeLessThan(10);
  });

  it("black fire spares the whole team that lit it", () => {
    const lit = {
      ...withPlayers(duos({ a1: "ocularAwakening" }), { a2: { position: 1 }, b1: { position: 1 } }),
      blackFlames: [{ tile: 2, owner: "a1", turnsLeft: 9, burnsLeft: 2 }],
    };
    const ally = roll({ ...lit, currentPlayerIndex: 2 }, "a2", 1);
    const rival = roll({ ...lit, currentPlayerIndex: 1 }, "b1", 1);
    expect(ally.events.map(({ type }) => type)).not.toContain("flamesScorched");
    expect(rival.events.map(({ type }) => type)).toContain("flamesScorched");
  });

  it("the EMP blacks out the rivals only", () => {
    const { state } = activate(readyAbility(duos({ a1: "empPulse" }), "a1"), "a1");
    expect(["a2", "b1", "b2"].map((id) => playerOf(state, id).emp > 0)).toEqual([false, true, true]);
  });
});

describe("winning as a team", () => {
  it("the winner's team shares the first place, the others go by their member furthest along", () => {
    const state = withPlayers(duos(), {
      a1: { position: 3 },
      a2: { position: 5 },
      b1: { position: duos().board.finishTile },
      b2: { position: 1 },
    });
    expect(standingsOf(state.board, state.players, "b1")).toEqual([
      { playerId: "b1", place: 1 },
      { playerId: "b2", place: 1 },
      { playerId: "a2", place: 2 },
      { playerId: "a1", place: 2 },
    ]);
  });

  it("giving up hands the match to the rivals, never to the teammate ahead", () => {
    const state = withPlayers(duos(), { a2: { position: 20 }, b1: { position: 2 }, b2: { position: 4 } });
    expect(send(state, { type: "giveUp", playerId: "a1" }).state.winnerId).toBe("b2");
  });
});

describe("cards for teammates", () => {
  const holding = (id: "friendlyShove" | "sharedBreath" | "battleCry") =>
    withPlayer(duos(), "a1", { hand: [card(id)], energy: 10 });

  it("Friendly Shove walks the teammate 3 tiles and the tile acts on them", () => {
    const start = withPlayers(holding("friendlyShove"), { a2: { position: 2, skipTurns: 0 } });
    const state = withTileEffect(start, 5, { kind: "skipTurn" });
    const after = play(state, "a1", "test:friendlyShove", { targetId: "a2" }).state;
    expect(playerOf(after, "a2")).toMatchObject({ position: 5, skipTurns: 1 });
    expect(after.players[after.currentPlayerIndex]?.id).toBe("a1");
    expect(() => play(state, "a1", "test:friendlyShove", { targetId: "b1" })).toThrow("INVALID_TARGET");
  });

  it("Friendly Shove can't be spent on a teammate off the board", () => {
    const inside = withPlayer(holding("friendlyShove"), "a2", { skipTurns: 1, swallowed: { beastId: "x", back: 10 } });
    expect(() => play(inside, "a1", "test:friendlyShove", { targetId: "a2" })).toThrow("NO_ALLY");
    const shared = withPlayer(holding("sharedBreath"), "a2", { skipTurns: 1, swallowed: { beastId: "x", back: 10 } });
    expect(playerOf(play(shared, "a1", "test:sharedBreath", { targetId: "a2" }).state, "a2").skipTurns).toBe(0);
  });

  it("Friendly Shove over the finish wins it for the team", () => {
    const { finishTile } = duos().board;
    const state = withPlayer(holding("friendlyShove"), "a2", { position: finishTile - 2 });
    const after = play(state, "a1", "test:friendlyShove", { targetId: "a2" }).state;
    expect(after).toMatchObject({ status: "finished", winnerId: "a2" });
  });

  it("Shared Breath gives the teammate 3 energy and one lost turn back", () => {
    const state = withPlayer(holding("sharedBreath"), "a2", { energy: 1, skipTurns: 2, chained: 2 });
    const after = playerOf(play(state, "a1", "test:sharedBreath", { targetId: "a2" }).state, "a2");
    expect(after).toMatchObject({ energy: 4, skipTurns: 1, chained: 1 });
    const free = withPlayer(holding("sharedBreath"), "a2", { skipTurns: 1, chained: 1 });
    expect(playerOf(play(free, "a1", "test:sharedBreath", { targetId: "a2" }).state, "a2")).toMatchObject({
      skipTurns: 0,
      chained: 0,
    });
  });

  it("Battle Cry adds 3 to the next roll of the whole team, not the rivals'", () => {
    const { state } = play(holding("battleCry"), "a1", "test:battleCry");
    const bonus = (id: string) => playerOf(state, id).diceBonuses;
    expect(bonus("a1")).toEqual([{ amount: 3, rolls: 1 }]);
    expect(bonus("a2")).toEqual([{ amount: 3, rolls: 1 }]);
    expect(bonus("b1")).toEqual([]);
  });

  it("are dead in the hand of someone with no teammate", () => {
    const solo = createGame(
      CLASSIC_BOARD,
      [
        { id: "x", name: "x" },
        { id: "y", name: "y" },
      ],
      { seed: 1 },
    );
    const state = withPlayer(solo, "x", { hand: [card("battleCry")], energy: 10 });
    expect(() => play(state, "x", "test:battleCry")).toThrow("NO_ALLY");
  });
});
