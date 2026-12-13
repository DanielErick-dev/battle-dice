import { describe, expect, it } from "vitest";
import { pushPath, stepsTo, tilesAhead, walkPath } from "./paths";
import { createBoard, linkRift, type BoardDefinition } from "./board";
import { TRACK_LENGTH } from "./realms";
import { openRift } from "../characters/zarek/rifts";

/** Two portals into hell (5, out at 8; 12, out at 18): its track runs 21–38 and leads on to 8. */
const board = createBoard({
  size: 20,
  effects: {
    5: { kind: "portal", to: 8, realm: "infernal" },
    12: { kind: "portal", to: 18, realm: "infernal" },
  },
} satisfies BoardDefinition);
const HELL_FIRST = 21;
const HELL_LAST = HELL_FIRST + TRACK_LENGTH - 1;
const byLatePortal = { portal: 12, exit: 18 };

const take = (tiles: Iterable<number>, count: number) => {
  const taken: number[] = [];
  for (const tile of tiles) {
    if (taken.length === count) break;
    taken.push(tile);
  }
  return taken;
};

describe("walkPath", () => {
  it("walks forward tile by tile", () => {
    expect(walkPath(board, 3, 4)).toEqual([4, 5, 6, 7]);
  });

  it("stops at the finish without bouncing back", () => {
    expect(walkPath(board, 17, 6)).toEqual([18, 19, 20]);
    expect(walkPath(board, 20, 3)).toEqual([]);
  });

  it("goes nowhere for no steps", () => {
    expect(walkPath(board, 3, 0)).toEqual([]);
  });

  it("leaves a realm by the exit of the portal the player came in by", () => {
    expect(walkPath(board, HELL_LAST - 1, 3, byLatePortal)).toEqual([HELL_LAST, 18, 19]);
    // Without knowing how they came in, the track's own link (the first portal's exit).
    expect(walkPath(board, HELL_LAST, 1)).toEqual([8]);
  });

  it("walks through a rift opened on the way", () => {
    const rift = openRift(board, 3, "zarek", { kind: "skipTurn" }, false);
    expect(walkPath(linkRift(board, rift), 3, 2)).toEqual([rift.id, 4]);
  });
});

describe("pushPath", () => {
  it("goes back tile by tile and stops at the start", () => {
    expect(pushPath(board, 6, 3)).toEqual([5, 4, 3]);
    expect(pushPath(board, 3, 5)).toEqual([2, 1]);
    expect(pushPath(board, 1, 2)).toEqual([]);
  });

  it("pushes off a realm's first tile back onto the portal the player came in by", () => {
    expect(pushPath(board, HELL_FIRST + 1, 3, byLatePortal)).toEqual([HELL_FIRST, 12, 11]);
    expect(pushPath(board, HELL_FIRST, 1)).toEqual([5]);
  });
});

describe("tilesAhead", () => {
  it("lists the tiles after the given one, up to the finish", () => {
    expect([...tilesAhead(board, 16)]).toEqual([17, 18, 19, 20]);
    expect([...tilesAhead(board, 20)]).toEqual([]);
  });

  it("follows a realm track's own link out", () => {
    expect(take(tilesAhead(board, HELL_LAST - 1), 3)).toEqual([HELL_LAST, 8, 9]);
  });

  it("yields lazily, so a scan may stop early", () => {
    expect(take(tilesAhead(board, 1), 2)).toEqual([2, 3]);
  });
});

describe("stepsTo", () => {
  it("counts the tiles up to the target", () => {
    expect(stepsTo(board, 1, 4)).toBe(3);
    expect(stepsTo(board, 4, 4)).toBe(0);
  });

  it("counts a rift opened on the way as one more step", () => {
    const rift = openRift(board, 2, "rival", { kind: "skipTurn" }, false);
    expect(stepsTo(linkRift(board, rift), 1, 4)).toBe(4);
  });
});
