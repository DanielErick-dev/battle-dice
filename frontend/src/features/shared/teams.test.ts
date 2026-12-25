import { describe, expect, it } from "vitest";
import { teamLook, victoryLine } from "./teams";

const seat = (id: string, team: number | null) => ({ id, name: id.toUpperCase(), team });

describe("teams on screen", () => {
  it("names the whole winning team", () => {
    const players = [seat("a", 0), seat("b", 1), seat("c", 0), seat("d", 1)];
    expect(victoryLine(players, "c")).toBe("A e C venceram!");
    expect(victoryLine([seat("a", null), seat("b", null)], "b")).toBe("B venceu!");
  });

  it("gives each team its own look, and none to someone alone", () => {
    expect(new Set([0, 1, 2, 3].map((team) => teamLook(team)?.color)).size).toBe(4);
    expect(teamLook(null)).toBeNull();
    expect(teamLook(undefined)).toBeNull();
  });
});
