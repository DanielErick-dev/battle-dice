import { describe, expect, it } from "vitest";
import {
  botsWithoutSeat,
  changeTeam,
  fittingTeamSize,
  seatedBots,
  setupHref,
  soloBots,
  spareCharacters,
  toggleBot,
  resized,
  withTeams,
  type SetupSeat,
} from "./seatSetup";

const seat = (character: SetupSeat["character"], bot = false): SetupSeat => ({ character, bot });
const cast = (seats: readonly SetupSeat[]) => seats.map(({ character }) => character);

describe("team setup", () => {
  it("only splits seats that fill the teams", () => {
    expect([4, 6, 8, 5, 2, 3].map((seats) => fittingTeamSize(seats, 2))).toEqual([2, 2, 2, 0, 0, 0]);
    expect([6, 4].map((seats) => fittingTeamSize(seats, 3))).toEqual([3, 0]);
  });

  const bots = (seats: readonly SetupSeat[]) => spareCharacters(seats, null).map((character) => seat(character, true));

  it("fills the missing seats with characters nobody else is playing", () => {
    const seats = [seat("bjorn"), seat("fairy")];
    const duos = resized(seats, 4, bots(seats)).seats;
    expect(cast(duos).slice(0, 2)).toEqual(["bjorn", "fairy"]);
    expect(duos.slice(2).every(({ bot }) => bot)).toBe(true);
    expect(new Set(cast(duos)).size).toBe(4);
  });

  it("going from four duos to trios and back loses nobody", () => {
    const eight = bots([]).slice(0, 8);
    const trios = resized(eight, 6, []);
    expect(trios.seats).toEqual(eight.slice(0, 6));
    expect(resized(trios.seats, 8, trios.benched).seats).toEqual(eight);
  });

  it("never offers a locked character", () => {
    expect(spareCharacters([], 0)).not.toContain("seraphiel");
    expect(spareCharacters([], null)).toContain("seraphiel");
  });

  it("keeps each team together when one comes in or leaves", () => {
    const four = [seat("bjorn"), seat("fairy"), seat("kage"), seat("jester")];
    const six = withTeams(four, { size: 2, teams: 3, from: 2 }, bots(four));
    expect([six[0], six[3]].map((kept) => kept?.character)).toEqual(["bjorn", "kage"]);
    expect([six[1], six[4]].map((kept) => kept?.character)).toEqual(["fairy", "jester"]);
    expect(withTeams(six, { size: 2, teams: 2, from: 3 }, [])).toEqual(four);
  });

  it("swaps a player with the next team", () => {
    const four = [seat("bjorn"), seat("fairy"), seat("kage"), seat("jester", true)];
    expect(cast(changeTeam(four, 0, 2))).toEqual(["fairy", "bjorn", "kage", "jester"]);
    expect(changeTeam(four, 3, 2)).toEqual([four[0], four[1], four[3], four[2]]);
  });
});

describe("seat setup", () => {
  it("gives the computer every seat but the first when playing alone", () => {
    expect(soloBots(1)).toEqual([]);
    expect(soloBots(4)).toEqual([1, 2, 3]);
    expect(soloBots(0)).toEqual([]);
  });

  it("drops bots whose seat is gone and toggles one seat", () => {
    expect(seatedBots([1, 3, 2], 3)).toEqual([1, 2]);
    expect(toggleBot([1, 2], 2)).toEqual([1]);
    expect(toggleBot([1], 3)).toEqual([1, 3]);
  });

  it("moves the later bots up one when a seat is removed", () => {
    expect(botsWithoutSeat([0, 1, 3], 1)).toEqual([0, 2]);
    expect(botsWithoutSeat([2], 3)).toEqual([2]);
  });

  const base = {
    party: false,
    boardId: "classic",
    mapId: "island",
    seats: ["zephyr", "bjorn"],
    bots: [1],
    hourglass: true,
    chargedAbilities: false,
  };

  it("links a one-screen match with 1-based bots and the hourglass only when off", () => {
    expect(setupHref(base)).toBe("/partida?tabuleiro=classic&mapa=island&jogadores=zephyr%2Cbjorn&bots=2");
    expect(setupHref({ ...base, bots: [], hourglass: false, chargedAbilities: true })).toBe(
      "/partida?tabuleiro=classic&mapa=island&jogadores=zephyr%2Cbjorn&carregadas=1&ampulheta=0",
    );
  });

  it("says the team size only in a team match", () => {
    expect(setupHref({ ...base, teamSize: 2 })).toContain("&times=2");
    expect(setupHref({ ...base, party: true, teamSize: 2 })).toContain("&times=2");
    expect(setupHref({ ...base, teamSize: 0 })).not.toContain("times");
  });

  it("links party mode to the TV room, without the hourglass", () => {
    expect(setupHref({ ...base, party: true, hourglass: false })).toBe(
      "/mesa?tabuleiro=classic&mapa=island&jogadores=zephyr%2Cbjorn&bots=2",
    );
  });
});
