import { describe, expect, it } from "vitest";
import { CLEARING, TENTS } from "./grounds";
import { cameraDistance, campSpots, type CampSeat } from "./layout";
import { tentCloth } from "./tent";

const seats = (teams: readonly (number | null)[], me = 0): CampSeat[] =>
  teams.map((team, index) => ({ id: `s${index}`, team, is_me: index === me }));

const PARTIES: { teams: (number | null)[] }[] = [
  { teams: [null] },
  { teams: [null, null] },
  { teams: Array<null>(8).fill(null) },
  { teams: [0, 1, 0, 1] },
  { teams: [0, 1, 0, 1, 0, 1] },
  { teams: [0, 1, 0, 1, 2, 2] },
  { teams: [0, 1, 0, 1, 2, 2, 3, 3] },
  // Halfway through forming the teams.
  { teams: [0, 0, 0] },
];

describe("campSpots", () => {
  it.each(PARTIES)("gives everyone a place of their own: $teams", ({ teams }) => {
    for (let me = 0; me < teams.length; me++) {
      const spots = [...campSpots(seats(teams, me)).values()];
      expect(spots).toHaveLength(teams.length);
      spots.forEach((spot, index) => {
        for (const other of spots.slice(index + 1)) {
          expect(Math.hypot(spot.x - other.x, spot.z - other.z)).toBeGreaterThan(1);
        }
      });
    }
  });

  it("puts my team on the left, me by the fire, and every rival on the right", () => {
    const spots = campSpots(seats([0, 1, 0, 1, 2, 2], 2));
    const [mate, rival, me] = ["s0", "s1", "s2"].map((id) => spots.get(id)!);
    expect(me!.x).toBeLessThan(0);
    expect(mate!.x).toBeLessThan(me!.x);
    expect(rival!.x).toBeGreaterThan(0);
    expect([...spots.values()].filter(({ mine }) => mine)).toHaveLength(2);
  });

  it("turns everyone towards the fire", () => {
    for (const { x, turn } of campSpots(seats([0, 1, 0, 1])).values()) expect(turn * x).toBeLessThan(0);
  });

  it("steps back for a wide party or a narrow screen", () => {
    const small = campSpots(seats([0, 1]));
    const large = campSpots(seats([0, 1, 0, 1, 0, 1]));
    expect(cameraDistance(large.values(), 1.5)).toBeGreaterThan(cameraDistance(small.values(), 1.5));
    expect(cameraDistance([], 0.8)).toBeGreaterThan(cameraDistance([], 2.4));
  });
});

it("the camp's props leave every spot free", () => {
  const placed = [...Object.values(CLEARING).flat(), ...TENTS];
  for (const { teams } of PARTIES) {
    for (const spot of campSpots(seats(teams)).values()) {
      for (const { x, z } of placed) expect(Math.hypot(spot.x - x, spot.z - z)).toBeGreaterThan(0.9);
    }
  }
});

it("a tent stands on the ground, 1 tall", () => {
  const cloth = tentCloth();
  cloth.computeBoundingBox();
  expect(cloth.boundingBox!.min.y).toBeCloseTo(0);
  expect(cloth.boundingBox!.max.y).toBeCloseTo(1);
  expect([...cloth.getAttribute("normal").array].every(Number.isFinite)).toBe(true);
});
