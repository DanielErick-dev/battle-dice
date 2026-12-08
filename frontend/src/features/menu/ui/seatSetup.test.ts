import { describe, expect, it } from "vitest";
import { botsWithoutSeat, seatedBots, setupHref, soloBots, toggleBot } from "./seatSetup";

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

  it("links party mode to the TV room, without the hourglass", () => {
    expect(setupHref({ ...base, party: true, hourglass: false })).toBe(
      "/mesa?tabuleiro=classic&mapa=island&jogadores=zephyr%2Cbjorn&bots=2",
    );
  });
});
