import { describe, expect, it } from "vitest";
import { createBoard } from "@/game/domain/board/board";
import type { Beast, Spider, Wolf } from "@/game/domain/characters/morwen/types";
import type { Player } from "@/game/domain/types";
import { TILE_SIZE, createBoardLayout, type Vec3 } from "@/features/shared/board/boardLayout";
import { boardPresetFor } from "@/features/shared/presets/boards";
import { besideRoad, frogSpot, spiderStand, webbed, wolfSeat } from "./morwenPlaces";

const preset = boardPresetFor("power-tournament");
const board = createBoard(preset.definition);
const layout = createBoardLayout(board, preset.columns);

const wolf = (id: string, prey: string): Wolf => ({
  id,
  owner: "p1",
  kind: "wolf",
  form: "grown",
  prey,
  rounds: {},
  fed: false,
  roundsLeft: null,
});
const spider = (targets: readonly string[], cub: Spider["cub"] = null): Spider => ({
  id: "s",
  owner: "p1",
  kind: "spider",
  targets,
  roundsLeft: 4,
  calm: 0,
  stirred: false,
  yanked: false,
  spots: {},
  cub,
});
const at = (id: string, position: number) => ({ id, position }) as Player;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

describe("where Morwen's beasts stand", () => {
  it("keeps the wolf and the spider off every tile of the main road", () => {
    const main = board.tiles.filter((tile) => !tile.track);
    for (const { id } of main) {
      for (const reach of [2.1, 2.5]) {
        const spot = besideRoad(board, layout, id, reach)!;
        expect(flat(spot, layout.position(id))).toBeCloseTo(reach, 5);
        const nearest = Math.min(...main.map((tile) => flat(spot, layout.position(tile.id))));
        expect(nearest, `tile ${id}, reach ${reach}`).toBeGreaterThan(TILE_SIZE * 0.6);
      }
    }
  });

  it("sits wolves on the same prey in a row, and ignores a pack on someone else", () => {
    const prey = at("p2", 30);
    const beasts: Beast[] = [wolf("other", "p3"), wolf("a", "p2"), wolf("b", "p2")];
    const seat = (id: string) => wolfSeat(board, layout, prey, beasts, id)!;
    const [first, second] = [seat("a"), seat("b")];
    expect(first).toEqual(wolfSeat(board, layout, prey, [wolf("a", "p2")], "a"));
    expect(flat(first, second)).toBeGreaterThan(1);
    expect(wolfSeat(board, layout, undefined, beasts, "a")).toBeNull();
  });

  it("stands the spider halfway between its two, leaving its spiderling's catch out", () => {
    const players = [at("p2", 30), at("p3", 33), at("p4", 60)];
    const held = spider(["p2", "p3", "p4"], { target: "p4", roundsLeft: 2 });
    expect(webbed(held, players).map(({ id }) => id)).toEqual(["p2", "p3"]);
    expect(spiderStand(board, layout, held, players, [])).toEqual(besideRoad(board, layout, 32, 2.5));
  });

  it("moves the spider along the road when a wolf already sits there", () => {
    const players = [at("p2", 30), at("p3", 32)];
    const held = spider(["p2", "p3"]);
    const clear = spiderStand(board, layout, held, players, [])!;
    const crowded = spiderStand(board, layout, held, players, [wolf("w", "p3")])!;
    expect(flat(clear, crowded)).toBeGreaterThan(1);
  });

  it("keeps the frog on its own tile", () => {
    const frog = { id: "f", owner: "p1", kind: "frog", form: "grown", tile: 20, roundsLeft: 4, eaten: [] } as const;
    expect(flat(frogSpot(board, layout, frog).at, layout.position(20))).toBeLessThan(1);
  });
});
