import { canSacrificeEnergy } from "@/game/domain/cards/hand";
import { describe, expect, it } from "vitest";
import { card, newGame, playerOf, withPlayer } from "@/game/domain/testing";
import type { Player } from "@/game/domain/types";
import { corruptedSlots, handOverlap, missingPick, needsChoiceToPlay, togglePick } from "./handRules";

function player(patch: Partial<Player>): Player {
  const state = newGame({ size: 30, effects: {} }, { a: "doubleCast", b: "doubleCast" });
  return playerOf(withPlayer(state, "a", patch), "a");
}

describe("missingPick", () => {
  it("asks for each pick the card needs, in order, until the choice has them all", () => {
    expect(missingPick("seraphJudgment", {})).toBe("blessings");
    expect(missingPick("seraphJudgment", { blessings: ["wings", "halo"] })).toBeNull();
    expect(missingPick("livingGrimoire", { targetId: "b" })).toBe("clauses");
    expect(missingPick("scarletSupernova", {})).toBe("sacrifices");
    expect(missingPick("scarletSupernova", { sacrificeUids: ["x"] })).toBeNull();
  });

  it("needs nothing for a plain card", () => {
    expect(missingPick("windStep", {})).toBeNull();
  });
});

describe("needsChoiceToPlay", () => {
  it("holds back cards that ask for a value, a target or an element", () => {
    expect(needsChoiceToPlay("fateRune")).toBe(true);
    expect(needsChoiceToPlay("arcaneBlast")).toBe(true);
    expect(needsChoiceToPlay("elementalExchange")).toBe(true);
    expect(needsChoiceToPlay("windStep")).toBe(false);
  });
});

describe("canSacrificeEnergy", () => {
  it("needs the energy, room in the hand and a card left to draw", () => {
    const base = player({ energy: 5, hand: [], deck: [card("windStep")], discard: [] });
    expect(canSacrificeEnergy(base)).toBe(true);
    expect(canSacrificeEnergy({ ...base, energy: 0 })).toBe(false);
    expect(canSacrificeEnergy({ ...base, deck: [] })).toBe(false);
    expect(canSacrificeEnergy({ ...base, deck: [], discard: [card("windStep")] })).toBe(true);
  });
});

describe("handOverlap", () => {
  it("tucks the cards further under as the hand fills up", () => {
    expect(handOverlap(3)).toBe("-mt-16 sm:-mt-20");
    expect(handOverlap(4)).toBe("-mt-24 sm:-mt-32");
    expect(handOverlap(6)).toBe("-mt-24 sm:-mt-[8.5rem]");
    expect(handOverlap(8)).toBe("-mt-28 sm:-mt-[9.6rem]");
  });
});

describe("corruptedSlots", () => {
  it("spreads the corrupted cards through the hand", () => {
    expect(corruptedSlots(6, 2)).toEqual([2, 4]);
  });

  it("puts them on top of an empty hand", () => {
    expect(corruptedSlots(0, 2)).toEqual([-1, -1]);
  });

  it("keeps them after a real card when the hand is small", () => {
    expect(corruptedSlots(1, 3)).toEqual([0, 0, 0]);
  });
});

describe("togglePick", () => {
  it("adds while there's room and takes a picked one back out", () => {
    expect(togglePick(["a"], "b", 2)).toEqual(["a", "b"]);
    expect(togglePick(["a", "b"], "a", 2)).toEqual(["b"]);
  });

  it("returns the same array when full, so nothing re-renders", () => {
    const full = ["a", "b"];
    expect(togglePick(full, "c", 2)).toBe(full);
  });
});
