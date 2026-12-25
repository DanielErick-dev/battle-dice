import { describe, expect, it } from "vitest";
import { MAX_LOCAL_PLAYERS } from "@/features/characters";
import { CAMERA_FOV, cameraDistance, FIGURE_HEIGHT, LOOK_AT_Y, podiumSpots } from "./layout";

const half = Math.tan((CAMERA_FOV * Math.PI) / 360);

describe("podium", () => {
  it("has a spot for every player, the champion in front of all", () => {
    const [champion, ...others] = podiumSpots(MAX_LOCAL_PLAYERS);
    expect(others).toHaveLength(MAX_LOCAL_PLAYERS - 1);
    expect(others.every(({ z }) => z < champion!.z)).toBe(true);
  });

  it.each([16 / 9, 4 / 3, 9 / 16])("keeps everyone on screen at aspect %f, for any number of players", (aspect) => {
    for (let players = 1; players <= MAX_LOCAL_PLAYERS; players += 1) {
      const spots = podiumSpots(players);
      const camera = spots[0]!.z + cameraDistance(spots, aspect);
      for (const { x, z, step } of spots) {
        const reach = (camera - z) * half;
        expect(Math.abs(x) + 0.5).toBeLessThan(reach * aspect);
        expect(step + FIGURE_HEIGHT - LOOK_AT_Y).toBeLessThan(reach);
      }
    }
  });

  it.each([
    [2, 8],
    [3, 6],
  ])("puts a winning team of %i in front and keeps all %i on screen", (champions, players) => {
    const spots = podiumSpots(players, champions);
    expect(spots).toHaveLength(players);
    const front = spots.slice(0, champions);
    expect(spots.slice(champions).every(({ z }) => z < front[0]!.z)).toBe(true);
    expect(new Set(front.map(({ z }) => z)).size).toBe(1);
    for (const aspect of [16 / 9, 9 / 16]) {
      const camera = front[0]!.z + cameraDistance(spots, aspect);
      for (const { x, z } of spots) expect(Math.abs(x) + 0.5).toBeLessThan((camera - z) * half * aspect);
    }
  });

  it("leaves the top fifth of the screen to the title over the champion", () => {
    const spots = podiumSpots(MAX_LOCAL_PLAYERS);
    const head = spots[0]!.step + FIGURE_HEIGHT - LOOK_AT_Y;
    expect(head / (cameraDistance(spots, 16 / 9) * half)).toBeLessThan(0.6);
  });
});
