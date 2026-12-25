import { describe, expect, it } from "vitest";
import { CARD_CATALOG } from "@/game/domain/cards/catalog";
import { cardGroups, filterGroups, type CardFilter } from "./cardCollection";

const EVERYTHING: CardFilter = { search: "", rarity: null, group: null };
const groups = cardGroups();
const idsOf = (filter: Partial<CardFilter>) =>
  filterGroups(groups, { ...EVERYTHING, ...filter }).flatMap(({ cards }) => cards.map((card) => card.id));

describe("the card collection", () => {
  it("shows every card once, except the ones no deck holds", () => {
    const real = Object.values(CARD_CATALOG).flatMap((card) => (card.token ? [] : [card.id]));
    expect([...idsOf({})].sort()).toEqual([...real].sort());
  });

  it("puts a character's own cards under them", () => {
    expect(idsOf({ group: "jester" })).toEqual(["coinToss", "markedCard", "bluff", "roulette", "allIn"]);
  });

  it("searches names and effects whatever the accents and case, along with the rarity", () => {
    expect(idsOf({ search: "BENCAO" })).toEqual(idsOf({ search: "bênção" }));
    expect(idsOf({ search: "roleta" })).toEqual(["roulette"]);
    expect(idsOf({ search: "roleta", rarity: "common" })).toEqual([]);
  });
});
