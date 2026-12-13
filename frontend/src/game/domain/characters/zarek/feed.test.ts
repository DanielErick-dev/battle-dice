import { describe, expect, it } from "vitest";
import { feedTheVoid } from "./feed";
import { abilityCycle } from "../../abilities/charge";
import { playerIn, type Draft } from "../../core/draft";
import { draftOf, newGame, withPlayers } from "../../testing";
import type { GameEvent } from "../../core/events";

const CYCLE = abilityCycle("theVoid");

function fed(events: GameEvent[], charges: { zarek?: number; echo?: number } = {}): Draft {
  const state = newGame({ size: 40, effects: {} }, { zarek: "theVoid", echo: "theVoid", rival: "doubleCast" });
  const draft = draftOf(
    withPlayers(state, {
      zarek: { abilityCharge: charges.zarek ?? 0 },
      echo: { abilityCharge: charges.echo ?? 0 },
      rival: { abilityCharge: 0 },
    }),
  );
  draft.events.push(...events);
  feedTheVoid(draft);
  return draft;
}
const newEvents = (draft: Draft, before: number) => draft.events.slice(before);

const sprung: GameEvent = { type: "trapTriggered", playerId: "rival", from: 12, to: 8 };

describe("feedTheVoid", () => {
  it("does nothing when no trap was fallen into, smashed or pinned", () => {
    const draft = fed([
      { type: "voidSwallowed", playerId: "zarek", tile: 12, item: { kind: "skipTurn" }, hidden: false },
    ]);
    expect(playerIn(draft, "zarek").abilityCharge).toBe(0);
    expect(draft.events).toHaveLength(1);
  });

  it("feeds every Void one charge per trap, and no one else", () => {
    const events: GameEvent[] = [
      sprung,
      { type: "hiddenTrapSprung", playerId: "rival", tile: 30, to: 25 },
      { type: "trapDestroyed", playerId: "rival", tile: 40, hidden: false },
    ];
    const draft = fed(events);
    expect(playerIn(draft, "zarek").abilityCharge).toBe(3);
    expect(playerIn(draft, "echo").abilityCharge).toBe(3);
    expect(playerIn(draft, "rival").abilityCharge).toBe(0);
    expect(newEvents(draft, events.length)).toEqual([
      { type: "voidFed", playerId: "zarek", charge: 3 },
      { type: "voidFed", playerId: "echo", charge: 3 },
    ]);
  });

  it("counts each trap Arrow Rain pinned and each one Vinicius weeded", () => {
    const draft = fed([
      { type: "arrowsLoosed", playerId: "rival", targets: [], pinned: [12, 14], hidden: [] },
      { type: "trapWeeded", playerId: "rival", tile: 20, hidden: true },
    ]);
    expect(playerIn(draft, "zarek").abilityCharge).toBe(3);
  });

  it("stops at a full bar and announces the Void ready once", () => {
    const draft = fed([sprung, sprung, sprung], { zarek: CYCLE - 1 });
    expect(playerIn(draft, "zarek").abilityCharge).toBe(CYCLE);
    expect(newEvents(draft, 3)).toContainEqual({ type: "voidFed", playerId: "zarek", charge: 1 });
    expect(newEvents(draft, 3).filter((event) => event.type === "abilityReady")).toEqual([
      { type: "abilityReady", playerId: "zarek", ability: "theVoid" },
    ]);
  });

  it("says nothing for a Void already full", () => {
    const draft = fed([sprung], { zarek: CYCLE, echo: CYCLE });
    expect(newEvents(draft, 1)).toEqual([]);
  });
});
