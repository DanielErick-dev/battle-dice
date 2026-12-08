import { describe, expect, it } from "vitest";
import { newGame, playerOf, withPlayer } from "@/game/domain/testing";
import type { Player } from "@/game/domain/types";
import { playerBadges } from "./playerBadges";

const BOARD = { size: 30, effects: {} };

function player(patch: Partial<Player> = {}): Player {
  const state = newGame(BOARD, { a: "doubleCast", b: "doubleCast" });
  return playerOf(withPlayer(state, "a", patch), "a");
}

const labels = (badges: ReturnType<typeof playerBadges>) => badges.map((badge) => badge.label);

describe("playerBadges", () => {
  it("shows nothing on a player with nothing on them", () => {
    expect(playerBadges(player(), null, "a")).toEqual([]);
  });

  it("adds the count only when there is more than one", () => {
    expect(labels(playerBadges(player({ skipTurns: 1 }), null, "a"))).toEqual(["Perde a vez"]);
    expect(labels(playerBadges(player({ skipTurns: 2 }), null, "a"))).toEqual(["Perde a vez ×2"]);
  });

  it("keeps the panel's order", () => {
    const badges = playerBadges(player({ containedRolls: 1, skipTurns: 1, burning: 2 }), null, "a");
    expect(badges.map((badge) => badge.id)).toEqual(["skip", "burning", "contained"]);
  });

  it("counts the Inversion on its owner only, one less on her own turn", () => {
    const inversion = { owner: "a", turnsLeft: 3 };
    expect(labels(playerBadges(player(), inversion, "b"))).toEqual(["⚗️ Inversão ×3"]);
    expect(labels(playerBadges(player(), inversion, "a"))).toEqual(["⚗️ Inversão ×2"]);
    expect(playerBadges(player(), { owner: "b", turnsLeft: 3 }, "a")).toEqual([]);
  });
});
