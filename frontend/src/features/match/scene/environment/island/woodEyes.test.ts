import { describe, expect, it } from "vitest";
import { createBoard } from "@/game/domain/board/board";
import { POWER_TOURNAMENT_BOARD } from "@/game/domain/board/presets";
import { createBoardLayout } from "@/features/shared/board/boardLayout";
import { islandShape, trailDistance } from "./terrain";
import { scatterProps } from "./scatter";
import { EYES_OFF_TRAIL, eyeSpots } from "./woodEyes";

const layout = createBoardLayout(createBoard(POWER_TOURNAMENT_BOARD), 20);
const shape = islandShape(layout.trail);
const { trees } = scatterProps(shape, layout.trail, []);

describe("eyes in the woods", () => {
  it("watch from among the pines, well away from the trail", () => {
    const spots = eyeSpots(trees, shape, 12);
    expect(spots.length).toBeGreaterThan(0);
    expect(spots.length).toBeLessThanOrEqual(12);
    for (const [x, , z] of spots) expect(trailDistance(shape, x, z)).toBeGreaterThanOrEqual(EYES_OFF_TRAIL);
  });
});
