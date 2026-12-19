import { describe, expect, it } from "vitest";
import { createBoard } from "@/game/domain/board/board";
import { POWER_TOURNAMENT_BOARD } from "@/game/domain/board/presets";
import { TRACK_LENGTH } from "@/game/domain/board/realms";
import { itemAt } from "@/features/shared/collections/items";
import { createBoardLayout, TILE_PITCH } from "./boardLayout";
import { REALM_SLAB_HALF_WIDTH, realmPath } from "./realmPath";

describe.each(["infernal", "celestial"] as const)("the %s track", (realm) => {
  const path = realmPath(realm, TRACK_LENGTH);

  it("keeps every step short enough to run, and no two stretches on top of each other", () => {
    path.forEach(([x, y, z], index) => {
      path.slice(index + 1).forEach(([ox, oy, oz], later) => {
        const distance = Math.hypot(ox - x, oz - z);
        if (later === 0) {
          expect(Math.hypot(distance, oy - y)).toBeLessThan(TILE_PITCH * 1.4);
          expect(distance).toBeGreaterThan(TILE_PITCH);
        } else if (later > 1) expect(distance).toBeGreaterThan(REALM_SLAB_HALF_WIDTH[realm] * 2 + 0.6);
      });
    });
  });

  it("winds to both sides on its way to the camera", () => {
    const xs = path.map(([x]) => x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(8);
    path.slice(1).forEach(([, , z], index) => expect(z).toBeGreaterThan(itemAt(path, index)[2]));
  });

  it("sits clear of the board, each tile with its own curved slab", () => {
    const board = createBoard(POWER_TOURNAMENT_BOARD);
    const layout = createBoardLayout(board, 20);
    const track = board.tracks.find((candidate) => candidate.realm === realm);
    for (const tile of track?.tiles ?? []) {
      expect(Math.abs(layout.position(tile)[0])).toBeGreaterThan(layout.width / 2 + 10);
      expect(layout.slab(tile)?.outline).toHaveLength(4);
    }
  });
});

it("hell goes down and heaven climbs", () => {
  const rise = (realm: "infernal" | "celestial") => {
    const path = realmPath(realm, TRACK_LENGTH);
    return itemAt(path, TRACK_LENGTH - 1)[1] - itemAt(path, 0)[1];
  };
  expect(rise("infernal")).toBeLessThan(-1);
  expect(rise("celestial")).toBeGreaterThan(1);
});
