import { describe, expect, it } from "vitest";
import { createBoard } from "@/game/domain/board/board";
import { POWER_TOURNAMENT_BOARD } from "@/game/domain/board/presets";
import { createBoardLayout } from "@/features/shared/board/boardLayout";
import { islandShape, riverX } from "./terrain";
import { mistPockets } from "./mistPockets";

const layout = createBoardLayout(createBoard(POWER_TOURNAMENT_BOARD), 20);
const shape = islandShape(layout.trail);
const pockets = mistPockets(shape);
const cellAt = (x: number, z: number) => {
  const [minX, minZ, width, depth] = pockets.bounds;
  const column = Math.floor(((x - minX) / width) * pockets.size);
  const row = Math.floor(((z - minZ) / depth) * pockets.size);
  return pockets.cells[row * pockets.size + column] ?? 0;
};

describe("where the mist pools", () => {
  it("lies thick over the stream", () => {
    expect(cellAt(riverX(shape, shape.centerZ), shape.centerZ)).toBeGreaterThan(200);
  });

  it("keeps off the trail's tiles away from the stream", () => {
    const dry = layout.trail.filter(([x, , z]) => Math.abs(x - riverX(shape, z)) > 8);
    const thin = dry.filter(([x, , z]) => cellAt(x, z) < 20);
    expect(thin.length / dry.length).toBeGreaterThan(0.9);
  });
});
