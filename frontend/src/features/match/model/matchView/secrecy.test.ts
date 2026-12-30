import { describe, expect, it } from "vitest";
import { CLASSIC_BOARD } from "@/game/domain/board/presets";
import { createGame } from "@/game/domain/core/engine";
import { NO_WARDEN } from "@/game/domain/characters/warden/types";
import { createInitialView } from "./create";
import { maskView, secretSeer, vanished } from "./secrecy";
import { withPlayer } from "./updates";
import type { MatchView } from "./view";

const state = createGame(
  CLASSIC_BOARD,
  [
    { id: "warden", name: "Guardião", ability: "faceTheft" },
    { id: "rival", name: "Bjorn", ability: "untamed" },
  ],
  { seed: 1 },
);
const unseen = (clone: number | null): MatchView =>
  withPlayer(
    { ...createInitialView(state), specters: [{ tile: 7, owner: "warden", kind: "shadow" }] },
    "warden",
    () => ({ position: 12, warden: { ...NO_WARDEN, shadow: clone === null ? 2 : 0, clone } }),
  );

describe("secretSeer", () => {
  it("is the seat, or the one human against the computer", () => {
    expect(secretSeer("rival", state.players, [], false)).toBe("rival");
    expect(secretSeer(null, state.players, ["rival"], false)).toBe("warden");
    expect(secretSeer(null, state.players, [], false)).toBeNull();
    expect(secretSeer("rival", state.players, [], true)).toBeNull();
  });
});

describe("maskView", () => {
  it("shows the Warden everything of his own", () => {
    const view = unseen(null);
    expect(maskView(view, "warden")).toBe(view);
  });

  it("hides an unseen Warden, his traps and the camera on him from everyone else", () => {
    const masked = maskView(unseen(null), "rival");
    expect(vanished(unseen(null), "rival")).toEqual(new Set(["warden"]));
    expect(masked.specters).toEqual([]);
    expect(masked.activePlayerId).toBe("");
  });

  it("stands him where his clone is", () => {
    const masked = maskView(unseen(20), "rival");
    expect(masked.players.find((player) => player.id === "warden")?.position).toBe(20);
    expect(vanished(unseen(20), "rival").size).toBe(0);
    expect(masked.activePlayerId).toBe("warden");
  });

  it("tells only its owner that an ability is ready", () => {
    const view: MatchView = {
      ...createInitialView(state),
      effect: { kind: "abilityReady", playerId: "rival", from: 1, to: 1, ability: { id: "untamed" } },
      log: [{ id: 1, event: { type: "abilityReady", playerId: "rival", ability: "untamed" } }],
    };
    expect(maskView(view, "rival")).toBe(view);
    for (const seer of ["warden", null]) {
      expect(maskView(view, seer)).toMatchObject({ effect: null, log: [] });
    }
  });

  it("turns a bot's draw face down for everyone, a table with no one's eyes included", () => {
    const view = createInitialView(state);
    const drawing = { id: 1, playerId: "rival", card: { id: 9, cardId: "healingHerb" } };
    const drawn = { ...view, fx: { ...view.fx, drawing } } as unknown as MatchView;
    for (const seer of ["warden", null]) {
      expect(maskView(drawn, seer).fx.drawing?.card.cardId).not.toBe("healingHerb");
    }
    expect(maskView(drawn, "rival").fx.drawing?.card.cardId).toBe("healingHerb");
  });
});
