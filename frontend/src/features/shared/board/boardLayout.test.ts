import { describe, expect, it } from "vitest";
import { POWER_TOURNAMENT_BOARD, TRAINING_BOARD } from "@/game/domain/board/presets";
import { createBoard, linkRift } from "@/game/domain/board/board";
import { openRift, riftsOf, withRifts } from "@/game/domain/characters/zarek/rifts";
import type { Board, TileId } from "@/game/domain/types";
import { CLASSIC_BOARD } from "@/game/domain/board/presets";
import { createGame } from "@/game/domain/core/engine";
import type { Player } from "@/game/domain/types";
import {
  createBoardLayout,
  crowdChairScale,
  startSlot,
  tileOffsetFor,
  TILE_PITCH,
  TILE_SIZE,
  withRiftPositions,
} from "./boardLayout";
import { itemAt } from "@/features/shared/collections/items";

describe("the winding trail", () => {
  for (const [name, definition, columns] of [
    ["training", TRAINING_BOARD, 5],
    ["power tournament", POWER_TOURNAMENT_BOARD, 20],
  ] as const) {
    it(`lays every main tile of the ${name} board a step apart, never on top of another`, () => {
      const board = createBoard(definition);
      const layout = createBoardLayout(board, columns);
      expect(layout.trail).toHaveLength(board.finishTile);
      layout.trail.forEach(([x, , z], index) => {
        expect(layout.position(index + 1)).toEqual([x, 0, z]);
        if (index === 0) return;
        const [px, , pz] = itemAt(layout.trail, index - 1);
        expect(Math.hypot(x - px, z - pz)).toBeCloseTo(TILE_PITCH, 0);
        for (let other = 0; other < index - 1; other++) {
          const [ox, , oz] = itemAt(layout.trail, other);
          expect(Math.hypot(x - ox, z - oz), `${index + 1} vs ${other + 1}`).toBeGreaterThan(TILE_SIZE);
        }
      });
    });
  }
});

describe("the start plaza", () => {
  it("lines the players up side by side in turn order, none ahead of another", () => {
    const slots = [0, 1, 2, 3].map((slot) => startSlot(slot, 4));
    expect(new Set(slots.map(([along]) => along)).size).toBe(1);
    const across = slots.map(([, side]) => side);
    expect(across).toEqual([...across].sort((a, b) => b - a));
    expect(across[0]).toBeCloseTo(-itemAt(across, 3));
  });

  it("starts a second row further back past four players", () => {
    const [frontAlong] = startSlot(0, 6);
    const [backAlong, backAcross] = startSlot(4, 6);
    expect(backAlong).toBeLessThan(frontAlong);
    expect(backAcross).toBeGreaterThan(0);
  });
});

function tileMates(count: number, seated: number): Player[] {
  const { players } = createGame(
    CLASSIC_BOARD,
    Array.from({ length: count }, (_, index) => ({ id: `p${index}`, name: `P${index}` })),
    { seed: 1 },
  );
  return players.map((player, index) => ({ ...player, position: 7, skipTurns: index < seated ? 1 : 0 }));
}

describe("figures sharing a tile", () => {
  const along = [0, 1] as const;

  it("lines everyone up across the road, a throne's width apart, when someone sits out", () => {
    const players = tileMates(3, 2);
    const spots = players.map((player) => tileOffsetFor(player, players, along));
    // The path runs along +z here: the row spreads over x only.
    expect(spots.every(([, , z]) => z === 0)).toBe(true);
    const xs = spots.map(([x]) => x).sort((a, b) => a - b);
    expect(itemAt(xs, 1) - itemAt(xs, 0)).toBeCloseTo(1.9);
    expect(crowdChairScale(itemAt(players, 0), players)).toBe(1);
  });

  it("shrinks the spacing and the chairs once the row would reach too far out", () => {
    const players = tileMates(6, 1);
    const xs = players.map((player) => tileOffsetFor(player, players, along)[0]);
    expect(Math.max(...xs)).toBeCloseTo(3.8);
    expect(crowdChairScale(itemAt(players, 0), players)).toBeLessThan(1);
  });

  it("keeps the small staggered ranks when nobody sits", () => {
    const players = tileMates(3, 0);
    expect(Math.max(...players.map((player) => Math.abs(tileOffsetFor(player, players, along)[0])))).toBeLessThan(1);
  });
});

describe("Zarek's rifts", () => {
  const trap = { kind: "trap", back: 4 } as const;
  const open = (board: Board, after: TileId) => linkRift(board, openRift(board, after, "zarek", trap, false));

  it("spreads rifts opened at the same spot, so none sits on another", () => {
    const plain = createBoard(TRAINING_BOARD);
    for (const anchors of [
      [10, 10],
      [10, 10, 10],
    ]) {
      const board = anchors.reduce(open, plain);
      const rifted = withRifts(plain, riftsOf(board));
      const layout = withRiftPositions(createBoardLayout(rifted, 5), rifted);
      const rifts = riftsOf(rifted).map(({ id }) => layout.position(id));
      const neighbours = [layout.position(10), layout.position(11)];
      rifts.forEach(([x, , z], index) => {
        for (const [ox, , oz] of [...rifts.slice(index + 1), ...neighbours])
          expect(Math.hypot(x - ox, z - oz)).toBeGreaterThan(TILE_SIZE * 0.9);
      });
    }
  });
});
