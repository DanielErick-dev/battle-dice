import { describe, expect, it } from "vitest";
import { CLASSIC_BOARD } from "@/game/domain/board/presets";
import { createGame } from "@/game/domain/core/engine";
import type { MatchView } from "./view";
import { createInitialView } from "./create";
import { canActivateAbility, canPlayCard, canRoll } from "./queries";
import { handsOff, viewerControls } from "./viewer";

const PLAYERS = [
  { id: "p1", name: "Aria" },
  { id: "p2", name: "Bran" },
];

function view(patch: Partial<MatchView> = {}): MatchView {
  return { ...createInitialView(createGame(CLASSIC_BOARD, PLAYERS, { seed: 1 })), ...patch };
}

const drawn = { uid: "c1", cardId: "windStep" } as const;
const NO_ANSWERS = { discard: false, ward: false, grace: false, raid: false, bluff: false, omen: false };

describe("viewerControls", () => {
  describe("hot-seat", () => {
    it("speaks for whoever's turn it is, exactly as the plain queries", () => {
      for (const shown of [view(), view({ isAnimating: true }), view({ activePlayerId: "p2" })]) {
        const controls = viewerControls(shown, []);
        expect(controls.viewerId).toBe(shown.activePlayerId);
        expect(controls.ownsTurn).toBe(true);
        expect(controls.canRoll).toBe(canRoll(shown));
        expect(controls.canPlayCard).toBe(canPlayCard(shown));
        expect(controls.canActivateAbility).toBe(canActivateAbility(shown));
        expect(controls.waitingFor).toBeNull();
      }
    });

    it("answers every prompt, whoever it is aimed at", () => {
      const controls = viewerControls(view({ pendingDiscard: { playerId: "p2", drawn } }), []);
      expect(controls.answers.discard).toBe(true);
      expect(controls.waitingFor).toBeNull();
    });
  });

  describe("pinned seat", () => {
    it("acts on its own turn", () => {
      const controls = viewerControls(view(), ["p1"]);
      expect(controls).toMatchObject({ viewerId: "p1", ownsTurn: true, canRoll: true, waitingFor: null });
    });

    it("only watches someone else's turn", () => {
      const controls = viewerControls(view(), ["p2"]);
      expect(controls).toEqual({
        viewerId: "p2",
        ownsTurn: false,
        canRoll: false,
        canPlayCard: false,
        canActivateAbility: false,
        answers: NO_ANSWERS,
        waitingFor: "p1",
      });
    });

    it("answers its own prompt even on someone else's turn", () => {
      const controls = viewerControls(view({ pendingDiscard: { playerId: "p2", drawn } }), ["p2"]);
      expect(controls.answers.discard).toBe(true);
      expect(controls.canRoll).toBe(false);
      expect(controls.waitingFor).toBeNull();
    });

    it("waits on whoever owes a prompt, even on its own turn", () => {
      const controls = viewerControls(view({ pendingDiscard: { playerId: "p2", drawn } }), ["p1"]);
      expect(controls.answers.discard).toBe(false);
      expect(controls.waitingFor).toBe("p2");
    });

    it("waits on no one once the match is over", () => {
      expect(viewerControls(view({ winnerId: "p1" }), ["p2"]).waitingFor).toBeNull();
    });
  });

  describe("several seats on one screen", () => {
    const FOUR = ["p1", "p2", "p3", "p4"].map((id) => ({ id, name: id }));
    const four = (patch: Partial<MatchView> = {}): MatchView => ({
      ...createInitialView(createGame(CLASSIC_BOARD, FOUR, { seed: 1 })),
      ...patch,
    });
    const shown = (patch: Partial<MatchView>) => viewerControls(four(patch), ["p1", "p3"]);

    it("shows whichever of them plays, else the next to", () => {
      const seen = ["p1", "p2", "p3", "p4"].map((activePlayerId) => shown({ activePlayerId }));
      expect(seen.map(({ viewerId }) => viewerId)).toEqual(["p1", "p3", "p3", "p1"]);
      expect(seen.map(({ canRoll }) => canRoll)).toEqual([true, false, true, false]);
    });

    it("turns to the one who owes an answer", () => {
      const asked = shown({ activePlayerId: "p2", pendingDiscard: { playerId: "p1", drawn } });
      expect(asked).toMatchObject({ viewerId: "p1", waitingFor: null, answers: { discard: true } });
    });

    it("only looks at a teammate's hand", () => {
      const looking = handsOff(shown({ activePlayerId: "p1" }));
      expect(looking).toMatchObject({ ownsTurn: false, canRoll: false, canPlayCard: false, canActivateAbility: false });
    });
  });

  describe("spectator", () => {
    it("shows no one's secrets and acts for no one, on any turn", () => {
      for (const shown of [view(), view({ activePlayerId: "p2" })]) {
        expect(viewerControls(shown, [], true)).toEqual({
          viewerId: null,
          ownsTurn: false,
          canRoll: false,
          canPlayCard: false,
          canActivateAbility: false,
          answers: NO_ANSWERS,
          waitingFor: shown.activePlayerId,
        });
      }
    });

    it("answers no prompt and names whoever owes it", () => {
      const controls = viewerControls(view({ pendingDiscard: { playerId: "p2", drawn } }), [], true);
      expect(controls.answers).toEqual(NO_ANSWERS);
      expect(controls.waitingFor).toBe("p2");
    });

    it("waits on no one once the match is over", () => {
      expect(viewerControls(view({ winnerId: "p1" }), [], true).waitingFor).toBeNull();
    });
  });
  it("never speaks for the computer's seats: on a bot's turn the screen only watches", () => {
    const botTurn = viewerControls(view({ activePlayerId: "p2" }), [], false, ["p2"]);
    expect(botTurn).toMatchObject({ viewerId: null, ownsTurn: false, canRoll: false, waitingFor: "p2" });
    expect(viewerControls(view({ activePlayerId: "p1" }), [], false, ["p2"]).ownsTurn).toBe(true);
  });
});
