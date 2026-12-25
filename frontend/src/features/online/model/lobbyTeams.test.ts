import { describe, expect, it } from "vitest";
import { evenTeams, nextTeam, roomCapacity, shownTeams } from "./lobbyTeams";

const seats = (...teams: (number | null)[]) => teams.map((team) => ({ team }));

describe("lobby teams", () => {
  it("are even with two or more, all full", () => {
    expect(evenTeams(seats(null, null, null), 0)).toBe(true);
    expect(evenTeams(seats(0, 1, 0, 1), 2)).toBe(true);
    expect(evenTeams(seats(0, 3, 0, 3), 2)).toBe(true);
    for (const uneven of [seats(0, 0), seats(0, 1), seats(0, 0, 1), seats(0, 0, 1, 2)]) {
      expect(evenTeams(uneven, 2)).toBe(false);
    }
  });

  it("only hold whole teams", () => {
    expect([0, 2, 3].map(roomCapacity)).toEqual([8, 8, 6]);
  });

  it("show two, plus an empty one to open while it fits", () => {
    expect(shownTeams(seats(0, 1), 2)).toEqual([0, 1, 2]);
    expect(shownTeams(seats(0), 2)).toEqual([0, 1]);
    expect(shownTeams(seats(0, 1, 2, 3), 2)).toEqual([0, 1, 2, 3]);
    expect(shownTeams(seats(0, 1), 3)).toEqual([0, 1]);
  });

  it("changing sides goes to the next one with a seat", () => {
    expect(nextTeam(seats(0, 1), { team: 0 }, 2)).toBe(1);
    expect(nextTeam(seats(0, 1, 1), { team: 0 }, 2)).toBe(2);
    expect(nextTeam(seats(0, 1, 1, 1), { team: 0 }, 3)).toBeNull();
    expect(nextTeam(seats(null), { team: null }, 0)).toBeNull();
  });
});
