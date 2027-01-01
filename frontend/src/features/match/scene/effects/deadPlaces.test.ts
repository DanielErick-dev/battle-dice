import { describe, expect, it } from "vitest";
import { POWER_TOURNAMENT_BOARD } from "@/game/domain/board/presets";
import { createGame } from "@/game/domain/core/engine";
import { createBoardLayout } from "@/features/shared/board/boardLayout";
import { deadStand, soulStand, spread, watchedBy } from "./deadPlaces";

const game = createGame(
  POWER_TOURNAMENT_BOARD,
  [
    { id: "n", name: "N", ability: "raiseDead" },
    { id: "r", name: "R", ability: "arrowRain" },
  ],
  { seed: 1 },
);
const layout = createBoardLayout(game.board, 20);
const undead = (id: string, tile: number) => ({ id, owner: "n", tile, of: "r" });
const flat = ([x, , z]: readonly number[], [a, , b]: readonly number[]) => Math.hypot(x! - a!, z! - b!);

describe("where the dead stand", () => {
  it("leaves the middle of the tile to the figures, yet stays on the stones", () => {
    for (const tile of [12, 40, 77, 133]) {
      const away = flat(deadStand(game.board, layout, undead("a", tile), [undead("a", tile)]), layout.position(tile));
      expect(away).toBeGreaterThan(0.9);
      expect(away).toBeLessThan(1.2);
    }
  });

  it("several on one tile stand apart", () => {
    const dead = [undead("a", 30), undead("b", 30), undead("c", 30)];
    const spots = dead.map((one) => deadStand(game.board, layout, one, dead));
    expect(flat(spots[0]!, spots[1]!)).toBeGreaterThan(0.6);
    expect(flat(spots[1]!, spots[2]!)).toBeGreaterThan(0.6);
    expect([0, 1, 2, 3, 4].map(spread)).toEqual([0, 1, -1, 2, -2]);
  });

  it("a soul hangs where its skeleton will get up", () => {
    expect(soulStand(game.board, layout, { tile: 30, of: "r" })).toEqual(
      deadStand(game.board, layout, undead("a", 30), [undead("a", 30)]),
    );
  });

  it("looks at a rival on its tile before its own master", () => {
    const at = (tile: number) => game.players.map((player) => ({ ...player, position: tile }));
    expect(watchedBy(undead("a", 30), at(30))).toBe("r");
    expect(watchedBy(undead("a", 30), at(31))).toBeNull();
  });
});
