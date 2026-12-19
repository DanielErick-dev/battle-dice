import { describe, expect, it } from "vitest";
import { createBoard, linkRift } from "../board/board";
import { standingsOf } from "./standings";

const plain = createBoard({ size: 30, effects: { 10: { kind: "portal", to: 20, realm: "infernal" } } });
const board = linkRift(plain, {
  id: plain.tiles.length + 1,
  role: "rift",
  effect: { kind: "none" },
  next: null,
  previous: null,
  rift: { owner: "a", doubled: false, after: 5 },
});
const at = (id: string, position: number) => ({ id, position, realmEntry: null });

describe("standings", () => {
  it("puts the winner first and the rest by how far they got", () => {
    const places = standingsOf(board, [at("a", 4), at("b", 30), at("c", 18)], "b");
    expect(places).toEqual([
      { playerId: "b", place: 1 },
      { playerId: "c", place: 2 },
      { playerId: "a", place: 3 },
    ]);
  });

  it("shares a place between players on the same tile", () => {
    const places = standingsOf(board, [at("a", 30), at("b", 7), at("c", 7), at("d", 2)], "a");
    expect(places.map(({ place }) => place)).toEqual([1, 2, 2, 4]);
  });

  it("counts a realm by its portal and a rift by the tile before it", () => {
    const onTrack = plain.tracks[0]!.tiles[3]!;
    const onRift = board.tiles.length;
    const places = standingsOf(board, [at("w", 30), at("rift", onRift), at("six", 6), at("hell", onTrack)], "w");
    expect(places.map(({ playerId }) => playerId)).toEqual(["w", "hell", "six", "rift"]);
  });

  it("is just the champion in a match alone", () => {
    expect(standingsOf(board, [at("a", 30)], "a")).toEqual([{ playerId: "a", place: 1 }]);
  });
});
