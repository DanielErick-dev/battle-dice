import { describe, expect, it } from "vitest";
import { CARD_CATALOG, type CardId } from "@/game/domain/cards/catalog";
import { FUSIBLE_CARDS } from "@/game/domain/cards/fusion";
import { BRIEF_LENGTH, cardBrief } from "./cardBrief";
import { cardText } from "./cardText";

const numbers = (text: string): string[] => text.match(/\d+/g) ?? [];

describe("what a card's small face says", () => {
  it.each(Object.keys(CARD_CATALOG) as CardId[])("%s fits, with no number its full text doesn't have", (id) => {
    expect(cardBrief(id).length).toBeLessThanOrEqual(BRIEF_LENGTH);
    const whole = numbers(cardText(id).description);
    expect(numbers(cardBrief(id)).filter((number) => !whole.includes(number))).toEqual([]);
  });

  it("keeps the fused form's own words", () => {
    for (const id of FUSIBLE_CARDS) expect(cardBrief(id, true)).toBe(cardText(id, true).description);
  });
});
