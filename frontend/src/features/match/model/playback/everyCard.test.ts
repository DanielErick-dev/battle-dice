import { describe, expect, it } from "vitest";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import type { CardId } from "@/game/domain/cards/catalog";
import { PLAYS } from "@/game/domain/cards/everyCard.test";
import type { GameEvent } from "@/game/domain/core/events";
import { withPlayers } from "@/game/domain/testing";
import type { GameState } from "@/game/domain/types";
import { createInitialView } from "../matchView";
import { updateSteps } from "./index";

/** No event tells these energy, hands or piles: only the closing sync brings them up to date. */
const LEFT_TO_SYNC: readonly CardId[] = [
  "healingHerb",
  "celestialLight",
  "lastHope",
  "facelessEclipse",
  "livingGrimoire",
  "avalanche",
  "glacialHunt",
  "celestialDesecration",
  "ashAura",
  "loveShield",
  "magnumOpus",
];

/** What the screen shows once every event has played, before the closing sync papers over any slip. */
function shown(before: GameState, events: readonly GameEvent[], after: GameState) {
  const steps = updateSteps(events, after, DEFAULT_TIMINGS).slice(0, -1);
  return steps.reduce((view, step) => step.apply(view), createInitialView(before));
}

type Seen = Pick<GameState, "players">;
const uids = (pile: readonly { uid: string }[]) => pile.map(({ uid }) => uid).sort();
const positions = ({ players }: Seen) => players.map(({ id, position }) => [id, position]);
const holdings = ({ players }: Seen) =>
  players.map(({ id, energy, hand, discard }) => ({ id, energy, hand: uids(hand), discard: uids(discard) }));

describe("playback of every card", () => {
  it.each(PLAYS)("$name leaves everyone where the rules do", ({ start, run }) => {
    const before = start();
    const { state, events } = run(before);
    expect(positions(shown(before, events, state))).toEqual(positions(state));
  });

  const told = PLAYS.filter(({ cardId }) => !LEFT_TO_SYNC.includes(cardId) && cardId !== "cursedHandSpasm");
  it.each(told)("$name leaves everyone with what the rules do", ({ start, run }) => {
    const before = start();
    const { state, events } = run(before);
    expect(holdings(shown(before, events, state))).toEqual(holdings(state));
  });
});

describe("cardPlayed takes what the card really cost", () => {
  it("a card forced by the Cursed Hand Spasm costs its player nothing on screen", () => {
    const forced = PLAYS.find(({ cardId }) => cardId === "cursedHandSpasm");
    if (!forced) return;
    const before = forced.start();
    const { state, events } = forced.run(before);
    expect(holdings(shown(before, events, state))).toEqual(holdings(state));
  });

  it("a card under a surcharge costs it on screen too", () => {
    const wind = PLAYS.find(({ cardId }) => cardId === "windStep");
    if (!wind) return;
    const laid = wind.start();
    const hand = laid.players[0]?.hand.map((card) => ({ ...card, surcharge: 1 }));
    const before = withPlayers(laid, { me: { hand } });
    const { state, events } = wind.run(before);
    expect(holdings(shown(before, events, state))).toEqual(holdings(state));
  });
});
