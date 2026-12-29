import { expect, it } from "vitest";
import { giveCard } from "../cards/hand";
import { projectState } from "../core/projection";
import { HARM_AHEAD_BOARD, card, cards, draftOf, newGame, playerOf, send, withPlayers } from "../testing";
import { KEEPS_TURN, settle } from "./shared";

it("a card for a full hand waits behind another prompt, unseen, and is asked about after it", () => {
  const start = newGame(HARM_AHEAD_BOARD, { morwen: "beastCall", ana: null });
  const full = withPlayers(start, { ana: { hand: cards(...Array.from({ length: 8 }, () => "windStep" as const)) } });
  const draft = draftOf(full);
  giveCard(draft, "ana", card("arcaneBlast", "late"));
  draft.omen = { kind: "farewell", playerId: "morwen", beastIds: ["old", "new"] };

  const { state: paused } = settle(draft, "morwen", KEEPS_TURN);
  expect(paused.pendingOmen?.kind).toBe("farewell");
  expect(JSON.stringify(projectState(paused, "morwen"))).not.toContain("late");

  const { state: asked } = send(paused, { type: "answerOmen", playerId: "morwen", beastId: "old" });
  expect(asked.pendingDiscard).toMatchObject({ playerId: "ana", drawn: { uid: "late" } });
  const { state: settled } = send(asked, { type: "discardCard", playerId: "ana", cardUid: "late" });
  expect(playerOf(settled, "ana").hand).toHaveLength(8);
  expect(settled.pendingDiscard).toBeNull();
});
